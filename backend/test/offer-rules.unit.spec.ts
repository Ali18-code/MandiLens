import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OfferStatus } from '../src/offers/entities/offer.entity';
import {
  validateOfferQuantity,
  validateOfferTransition,
} from '../src/offers/offer-rules';

describe('Marketplace — Offer Quantity Validation', () => {
  it('accepts quantity within available listing quantity', () => {
    assert.equal(validateOfferQuantity(50, 100).valid, true);
    assert.equal(validateOfferQuantity(100, 100).valid, true);
  });

  it('rejects zero, negative, or over-available quantities', () => {
    assert.equal(validateOfferQuantity(0, 100).valid, false);
    assert.equal(validateOfferQuantity(-10, 100).valid, false);
    const over = validateOfferQuantity(120, 100);
    assert.equal(over.valid, false);
    assert.match(over.reason ?? '', /exceeds available/i);
  });
});

describe('Marketplace — Offer Status Transition Rules', () => {
  const farmerId = 10;
  const buyerId = 20;
  const outsiderId = 99;

  it('prevents a buyer from accepting their own submitted offer on behalf of a farmer', () => {
    const res = validateOfferTransition({
      currentStatus: OfferStatus.SUBMITTED,
      action: 'accept',
      actorId: buyerId,
      farmerId,
      buyerId,
      lastActionById: buyerId,
      isExpired: false,
    });
    assert.equal(res.allowed, false);
  });

  it('allows the farmer to accept, counter, or reject a submitted offer', () => {
    for (const [action, expected] of [
      ['accept', OfferStatus.ACCEPTED],
      ['counter', OfferStatus.COUNTERED],
      ['reject', OfferStatus.REJECTED],
    ] as const) {
      const res = validateOfferTransition({
        currentStatus: OfferStatus.SUBMITTED,
        action,
        actorId: farmerId,
        farmerId,
        buyerId,
        lastActionById: buyerId,
        isExpired: false,
      });
      assert.equal(res.allowed, true);
      assert.equal(res.nextStatus, expected);
    }
  });

  it('allows buyer to accept a farmer counter-offer, but prevents farmer from accepting their own counter', () => {
    const farmerSelfAccept = validateOfferTransition({
      currentStatus: OfferStatus.COUNTERED,
      action: 'accept',
      actorId: farmerId,
      farmerId,
      buyerId,
      lastActionById: farmerId,
      isExpired: false,
    });
    assert.equal(farmerSelfAccept.allowed, false);

    const buyerAccept = validateOfferTransition({
      currentStatus: OfferStatus.COUNTERED,
      action: 'accept',
      actorId: buyerId,
      farmerId,
      buyerId,
      lastActionById: farmerId,
      isExpired: false,
    });
    assert.equal(buyerAccept.allowed, true);
    assert.equal(buyerAccept.nextStatus, OfferStatus.ACCEPTED);
  });

  it('allows only the buyer to withdraw before acceptance', () => {
    const farmerWithdraw = validateOfferTransition({
      currentStatus: OfferStatus.SUBMITTED,
      action: 'withdraw',
      actorId: farmerId,
      farmerId,
      buyerId,
      lastActionById: buyerId,
      isExpired: false,
    });
    assert.equal(farmerWithdraw.allowed, false);

    const buyerWithdraw = validateOfferTransition({
      currentStatus: OfferStatus.SUBMITTED,
      action: 'withdraw',
      actorId: buyerId,
      farmerId,
      buyerId,
      lastActionById: buyerId,
      isExpired: false,
    });
    assert.equal(buyerWithdraw.allowed, true);
    assert.equal(buyerWithdraw.nextStatus, OfferStatus.WITHDRAWN);
  });

  it('rejects unauthorized third parties, expired offers, and terminal offers', () => {
    assert.equal(
      validateOfferTransition({
        currentStatus: OfferStatus.SUBMITTED,
        action: 'accept',
        actorId: outsiderId,
        farmerId,
        buyerId,
        lastActionById: buyerId,
        isExpired: false,
      }).allowed,
      false,
    );

    assert.equal(
      validateOfferTransition({
        currentStatus: OfferStatus.SUBMITTED,
        action: 'accept',
        actorId: farmerId,
        farmerId,
        buyerId,
        lastActionById: buyerId,
        isExpired: true,
      }).allowed,
      false,
    );

    assert.equal(
      validateOfferTransition({
        currentStatus: OfferStatus.ACCEPTED,
        action: 'reject',
        actorId: farmerId,
        farmerId,
        buyerId,
        lastActionById: farmerId,
        isExpired: false,
      }).allowed,
      false,
    );
  });

  it('allows accepted offers to transition to completed and blocks further changes once completed', () => {
    const completeRes = validateOfferTransition({
      currentStatus: OfferStatus.ACCEPTED,
      action: 'complete',
      actorId: farmerId,
      farmerId,
      buyerId,
      lastActionById: farmerId,
      isExpired: false,
    });
    assert.equal(completeRes.allowed, true);
    assert.equal(completeRes.nextStatus, OfferStatus.COMPLETED);

    const afterComplete = validateOfferTransition({
      currentStatus: OfferStatus.COMPLETED,
      action: 'withdraw',
      actorId: buyerId,
      farmerId,
      buyerId,
      lastActionById: farmerId,
      isExpired: false,
    });
    assert.equal(afterComplete.allowed, false);
  });
});
