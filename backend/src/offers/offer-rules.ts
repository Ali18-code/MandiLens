import { OfferStatus } from './entities/offer.entity';

export type OfferAction =
  | 'accept'
  | 'reject'
  | 'counter'
  | 'withdraw'
  | 'complete';

export interface TransitionCheckInput {
  currentStatus: OfferStatus;
  action: OfferAction;
  actorId: number;
  farmerId: number;
  buyerId: number;
  lastActionById: number;
  isExpired: boolean;
}

export interface TransitionCheckResult {
  allowed: boolean;
  nextStatus?: OfferStatus;
  reason?: string;
}

const TERMINAL_STATUSES = new Set<OfferStatus>([
  OfferStatus.COMPLETED,
  OfferStatus.REJECTED,
  OfferStatus.WITHDRAWN,
  OfferStatus.EXPIRED,
]);

export function validateOfferQuantity(
  requestedQty: number,
  availableQty: number,
): { valid: boolean; reason?: string } {
  if (!Number.isFinite(requestedQty) || requestedQty <= 0) {
    return { valid: false, reason: 'Offer quantity must be greater than zero' };
  }
  if (requestedQty > availableQty) {
    return {
      valid: false,
      reason: `Offer quantity (${requestedQty}) exceeds available listing quantity (${availableQty})`,
    };
  }
  return { valid: true };
}

export function validateOfferTransition(
  input: TransitionCheckInput,
): TransitionCheckResult {
  const {
    currentStatus,
    action,
    actorId,
    farmerId,
    buyerId,
    lastActionById,
    isExpired,
  } = input;

  const isFarmer = actorId === farmerId;
  const isBuyer = actorId === buyerId;

  if (!isFarmer && !isBuyer) {
    return {
      allowed: false,
      reason: 'You are not authorized to act on this offer',
    };
  }

  if (TERMINAL_STATUSES.has(currentStatus)) {
    return {
      allowed: false,
      reason: `Offer is already ${currentStatus} and cannot be modified`,
    };
  }

  if (currentStatus === OfferStatus.ACCEPTED) {
    if (action === 'complete') {
      return { allowed: true, nextStatus: OfferStatus.COMPLETED };
    }
    return {
      allowed: false,
      reason: 'Accepted offers can only be marked as completed',
    };
  }

  if (action === 'complete') {
    return {
      allowed: false,
      reason: 'Only an accepted offer can be marked as completed',
    };
  }

  if (isExpired) {
    return {
      allowed: false,
      reason: 'Offer validity period has expired',
    };
  }

  if (action === 'withdraw') {
    if (!isBuyer) {
      return {
        allowed: false,
        reason: 'Only the buyer who submitted the offer can withdraw it',
      };
    }
    return { allowed: true, nextStatus: OfferStatus.WITHDRAWN };
  }

  if (action === 'reject') {
    if (currentStatus === OfferStatus.SUBMITTED && !isFarmer) {
      return {
        allowed: false,
        reason: 'Use withdraw to cancel your own submitted offer',
      };
    }
    return { allowed: true, nextStatus: OfferStatus.REJECTED };
  }

  if (action === 'accept') {
    if (currentStatus === OfferStatus.SUBMITTED && !isFarmer) {
      return {
        allowed: false,
        reason: 'Buyers cannot accept their own offer on behalf of a farmer',
      };
    }
    if (currentStatus === OfferStatus.COUNTERED && actorId === lastActionById) {
      return {
        allowed: false,
        reason: 'You cannot accept your own counter-offer; wait for the other party',
      };
    }
    return { allowed: true, nextStatus: OfferStatus.ACCEPTED };
  }

  if (action === 'counter') {
    if (actorId === lastActionById) {
      return {
        allowed: false,
        reason: 'Wait for the other party to respond before countering again',
      };
    }
    return { allowed: true, nextStatus: OfferStatus.COUNTERED };
  }

  return { allowed: false, reason: 'Unsupported offer action' };
}
