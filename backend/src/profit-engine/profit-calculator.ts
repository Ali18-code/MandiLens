import { PriceObservationStatus } from '../market-prices/entities/market-price.entity';

export interface CandidateCalculationInput {
  mandiId: number;
  mandiName: string;
  city: string;
  district: string;
  grade: string;
  observedPrice: number;
  observedUnitCode: string;
  observedUnitLabel: string;
  observedUnitBaseKg: number;
  targetUnitCode: string;
  targetUnitLabel: string;
  targetUnitBaseKg: number;
  quantity: number;
  observedAt: Date;
  ageDays: number;
  isStale: boolean;
  source: string;
  verificationStatus: PriceObservationStatus;
  distanceKm: number | null;
  transportCost: number | null;
  transportCostSource: string;
  commissionPercent: number;
  loadingUnloadingCost: number;
  packagingCost: number;
  otherCosts: number;
}

export interface SuitabilityBreakdown {
  score: number;
  weights: {
    netProceeds: number;
    freshness: number;
    transportConfidence: number;
    verification: number;
  };
  note: string;
}

export interface RankedMarketResult {
  rank: number;
  mandiId: number;
  mandiName: string;
  city: string;
  district: string;
  grade: string;
  originalPrice: number;
  originalUnitCode: string;
  originalUnitLabel: string;
  pricePerUnit: number;
  normalizedPricePerKg: number;
  unitConversionNote: string;
  grossValue: number;
  distanceKm: number | null;
  transportCost: number | null;
  transportCostKnown: boolean;
  transportCostSource: string;
  commissionPercent: number;
  commissionCost: number;
  loadingUnloadingCost: number;
  packagingCost: number;
  otherCosts: number;
  totalSellingCosts: number;
  netProceeds: number;
  priceObservedAt: string;
  ageDays: number;
  isStale: boolean;
  source: string;
  verificationStatus: PriceObservationStatus;
  warnings: string[];
  explanation: string;
  suitability: SuitabilityBreakdown;
}

export function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function convertPriceToTargetUnit(
  observedPrice: number,
  observedUnitBaseKg: number,
  targetUnitBaseKg: number,
): { pricePerKg: number; pricePerTargetUnit: number } {
  if (observedUnitBaseKg <= 0 || targetUnitBaseKg <= 0) {
    throw new Error('Unit conversion factors must be strictly positive');
  }
  const pricePerKg = observedPrice / observedUnitBaseKg;
  const pricePerTargetUnit = pricePerKg * targetUnitBaseKg;
  return {
    pricePerKg: Math.round(pricePerKg * 10000) / 10000,
    pricePerTargetUnit: roundCurrency(pricePerTargetUnit),
  };
}

export function haversineRoadEstimateKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const straightKm = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  // Apply standard 1.22x road-distance factor over straight-line distance
  return Math.round(straightKm * 1.22 * 10) / 10;
}

export function calculateCandidateOption(
  input: CandidateCalculationInput,
): Omit<RankedMarketResult, 'rank' | 'explanation' | 'suitability'> {
  const { pricePerKg, pricePerTargetUnit } = convertPriceToTargetUnit(
    input.observedPrice,
    input.observedUnitBaseKg,
    input.targetUnitBaseKg,
  );

  const grossValue = roundCurrency(input.quantity * pricePerTargetUnit);
  const commissionCost = roundCurrency(
    grossValue * (input.commissionPercent / 100),
  );
  const loadingUnloadingCost = roundCurrency(input.loadingUnloadingCost);
  const packagingCost = roundCurrency(input.packagingCost);
  const otherCosts = roundCurrency(input.otherCosts);

  const transportCostKnown = input.transportCost !== null;
  const effectiveTransportCost = transportCostKnown
    ? roundCurrency(input.transportCost as number)
    : 0;

  const totalSellingCosts = roundCurrency(
    effectiveTransportCost +
      commissionCost +
      loadingUnloadingCost +
      packagingCost +
      otherCosts,
  );

  const netProceeds = roundCurrency(grossValue - totalSellingCosts);

  const warnings: string[] = [];
  if (!transportCostKnown) {
    warnings.push(
      'Transport cost is unknown for this route and is NOT included in total costs. Enter a custom transport cost for an accurate comparison.',
    );
  }
  if (input.isStale) {
    warnings.push(
      `Price observation is ${input.ageDays} days old (older than 7 days) and may not reflect today's auction rate.`,
    );
  }
  if (input.verificationStatus !== PriceObservationStatus.VERIFIED) {
    warnings.push(
      `Price status is "${input.verificationStatus}" (unverified).`,
    );
  }

  const unitConversionNote =
    input.observedUnitCode === input.targetUnitCode &&
    input.observedUnitBaseKg === input.targetUnitBaseKg
      ? `Direct quote in ${input.targetUnitLabel} (${input.targetUnitBaseKg} kg).`
      : `Converted from PKR ${input.observedPrice.toLocaleString()}/${input.observedUnitLabel} (${input.observedUnitBaseKg} kg) → PKR ${pricePerKg.toFixed(2)}/kg → PKR ${pricePerTargetUnit.toLocaleString()}/${input.targetUnitLabel} (${input.targetUnitBaseKg} kg).`;

  return {
    mandiId: input.mandiId,
    mandiName: input.mandiName,
    city: input.city,
    district: input.district,
    grade: input.grade,
    originalPrice: roundCurrency(input.observedPrice),
    originalUnitCode: input.observedUnitCode,
    originalUnitLabel: input.observedUnitLabel,
    pricePerUnit: pricePerTargetUnit,
    normalizedPricePerKg: pricePerKg,
    unitConversionNote,
    grossValue,
    distanceKm: input.distanceKm,
    transportCost: transportCostKnown ? effectiveTransportCost : null,
    transportCostKnown,
    transportCostSource: input.transportCostSource,
    commissionPercent: input.commissionPercent,
    commissionCost,
    loadingUnloadingCost,
    packagingCost,
    otherCosts,
    totalSellingCosts,
    netProceeds,
    priceObservedAt: input.observedAt.toISOString(),
    ageDays: input.ageDays,
    isStale: input.isStale,
    source: input.source,
    verificationStatus: input.verificationStatus,
    warnings,
  };
}

export function rankAndExplainOptions(
  candidates: Array<
    Omit<RankedMarketResult, 'rank' | 'explanation' | 'suitability'>
  >,
): RankedMarketResult[] {
  const sorted = [...candidates].sort((a, b) => {
    // Primary ranking is always highest estimated net proceeds (Blueprint Section 7.4 & 7.6)
    if (b.netProceeds !== a.netProceeds) return b.netProceeds - a.netProceeds;
    if (a.transportCostKnown !== b.transportCostKnown) {
      return a.transportCostKnown ? -1 : 1;
    }
    if (a.ageDays !== b.ageDays) return a.ageDays - b.ageDays;
    if (a.verificationStatus !== b.verificationStatus) {
      return a.verificationStatus === PriceObservationStatus.VERIFIED ? -1 : 1;
    }
    if (a.totalSellingCosts !== b.totalSellingCosts) {
      return a.totalSellingCosts - b.totalSellingCosts;
    }
    return a.mandiId - b.mandiId;
  });

  if (sorted.length === 0) return [];

  const best = sorted[0];
  const maxNet = Math.max(...sorted.map((s) => s.netProceeds));
  const minNet = Math.min(...sorted.map((s) => s.netProceeds));
  const netSpread = maxNet - minNet;

  // Secondary optional suitability weights (design assumptions per Blueprint Section 7.6)
  const weights = {
    netProceeds: 60,
    freshness: 20,
    transportConfidence: 10,
    verification: 10,
  };

  return sorted.map((item, idx) => {
    const rank = idx + 1;
    let explanation: string;

    if (rank === 1) {
      if (sorted.length === 1) {
        explanation = item.transportCostKnown
          ? `Only eligible market option with estimated net proceeds of PKR ${item.netProceeds.toLocaleString()}.`
          : `Only eligible market option (PKR ${item.netProceeds.toLocaleString()} before unknown transport cost).`;
      } else {
        const second = sorted[1];
        const lead = roundCurrency(item.netProceeds - second.netProceeds);
        const headlineDiff = roundCurrency(
          item.pricePerUnit - second.pricePerUnit,
        );
        if (lead === 0) {
          explanation = `Tied for highest estimated net proceeds (PKR ${item.netProceeds.toLocaleString()}); ranked #1 due to fresher/more complete data.`;
        } else if (headlineDiff < 0) {
          explanation = `Highest estimated net proceeds — PKR ${lead.toLocaleString()} above ${second.mandiName} despite a lower headline price, due to lower estimated selling costs.`;
        } else {
          explanation = `Highest estimated net proceeds among ${sorted.length} eligible markets — PKR ${lead.toLocaleString()} higher than ${second.mandiName}.`;
        }
      }
    } else {
      const gap = roundCurrency(best.netProceeds - item.netProceeds);
      explanation =
        gap === 0
          ? `Same estimated net proceeds as #1 (${best.mandiName}).`
          : `PKR ${gap.toLocaleString()} lower estimated net proceeds than #1 (${best.mandiName}).`;
    }

    if (!item.transportCostKnown) {
      explanation += ' (Transport cost not yet entered.)';
    }

    const netRatio =
      netSpread > 0 ? (item.netProceeds - minNet) / netSpread : 1;
    const freshnessRatio =
      item.ageDays <= 2 ? 1 : item.ageDays <= 7 ? 0.75 : item.ageDays <= 30 ? 0.45 : 0.25;
    const transportRatio = item.transportCostKnown ? 1 : 0;
    const verificationRatio =
      item.verificationStatus === PriceObservationStatus.VERIFIED ? 1 : 0.4;

    const score = Math.round(
      netRatio * weights.netProceeds +
        freshnessRatio * weights.freshness +
        transportRatio * weights.transportConfidence +
        verificationRatio * weights.verification,
    );

    return {
      rank,
      ...item,
      explanation,
      suitability: {
        score,
        weights,
        note: 'Secondary heuristic score (60% net proceeds, 20% freshness, 10% transport confidence, 10% verification) — design assumption, not scientifically validated. Primary ranking always uses estimated net proceeds.',
      },
    };
  });
}
