import * as assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PriceObservationStatus } from '../src/market-prices/entities/market-price.entity';
import { MarketPricesService } from '../src/market-prices/market-prices.service';
import {
  calculateCandidateOption,
  convertPriceToTargetUnit,
  rankAndExplainOptions,
} from '../src/profit-engine/profit-calculator';

describe('Profit Engine — Unit Conversion', () => {
  it('converts PKR/kg to 40 kg maund accurately', () => {
    const res = convertPriceToTargetUnit(72.5, 1, 40);
    assert.equal(res.pricePerKg, 72.5);
    assert.equal(res.pricePerTargetUnit, 2900);
  });

  it('converts 50 kg bag price into 40 kg maund without direct unit mismatch', () => {
    const res = convertPriceToTargetUnit(3750, 50, 40);
    assert.equal(res.pricePerKg, 75);
    assert.equal(res.pricePerTargetUnit, 3000);
  });

  it('supports custom local maund convention (e.g. 37.32 kg)', () => {
    const res = convertPriceToTargetUnit(100, 1, 37.32);
    assert.equal(res.pricePerTargetUnit, 3732);
  });

  it('rejects non-positive unit factors', () => {
    assert.throws(() => convertPriceToTargetUnit(100, 0, 40));
    assert.throws(() => convertPriceToTargetUnit(100, 1, -5));
  });
});

describe('Profit Engine — Gross Value, Costs, Net Proceeds & Ranking', () => {
  it('reproduces Blueprint Section 7.3 worked example (lower headline price wins on net proceeds)', () => {
    const now = new Date();
    const marketA = calculateCandidateOption({
      mandiId: 1,
      mandiName: 'Market A',
      city: 'Lahore',
      district: 'Lahore',
      grade: 'A',
      observedPrice: 3000,
      observedUnitCode: 'maund',
      observedUnitLabel: 'Maund (40 kg)',
      observedUnitBaseKg: 40,
      targetUnitCode: 'maund',
      targetUnitLabel: 'Maund (40 kg)',
      targetUnitBaseKg: 40,
      quantity: 100,
      observedAt: now,
      ageDays: 0,
      isStale: false,
      source: 'Verified Bulletin',
      verificationStatus: PriceObservationStatus.VERIFIED,
      distanceKm: 200,
      transportCost: 12000,
      transportCostSource: 'User-entered',
      commissionPercent: 1, // 3,000
      loadingUnloadingCost: 2000,
      packagingCost: 1000,
      otherCosts: 0,
    });

    const marketB = calculateCandidateOption({
      mandiId: 2,
      mandiName: 'Market B',
      city: 'Faisalabad',
      district: 'Faisalabad',
      grade: 'A',
      observedPrice: 2900,
      observedUnitCode: 'maund',
      observedUnitLabel: 'Maund (40 kg)',
      observedUnitBaseKg: 40,
      targetUnitCode: 'maund',
      targetUnitLabel: 'Maund (40 kg)',
      targetUnitBaseKg: 40,
      quantity: 100,
      observedAt: now,
      ageDays: 0,
      isStale: false,
      source: 'Verified Bulletin',
      verificationStatus: PriceObservationStatus.VERIFIED,
      distanceKm: 20,
      transportCost: 4100,
      transportCostSource: 'User-entered',
      commissionPercent: 1, // 2,900
      loadingUnloadingCost: 0,
      packagingCost: 0,
      otherCosts: 0,
    });

    assert.equal(marketA.grossValue, 300000);
    assert.equal(marketA.totalSellingCosts, 18000);
    assert.equal(marketA.netProceeds, 282000);

    assert.equal(marketB.grossValue, 290000);
    assert.equal(marketB.totalSellingCosts, 7000);
    assert.equal(marketB.netProceeds, 283000);

    const ranked = rankAndExplainOptions([marketA, marketB]);
    assert.equal(ranked[0].mandiName, 'Market B');
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[1].mandiName, 'Market A');
    assert.equal(ranked[1].rank, 2);
    assert.match(ranked[0].explanation, /lower headline price/i);
  });

  it('never silently treats unknown transport cost as zero and adds explicit warning', () => {
    const candidate = calculateCandidateOption({
      mandiId: 5,
      mandiName: 'Remote Market',
      city: 'Quetta',
      district: 'Quetta',
      grade: 'Standard',
      observedPrice: 100,
      observedUnitCode: 'kg',
      observedUnitLabel: 'Kilogram (kg)',
      observedUnitBaseKg: 1,
      targetUnitCode: 'maund',
      targetUnitLabel: 'Maund (40 kg)',
      targetUnitBaseKg: 40,
      quantity: 10,
      observedAt: new Date(),
      ageDays: 1,
      isStale: false,
      source: 'UN WFP',
      verificationStatus: PriceObservationStatus.VERIFIED,
      distanceKm: null,
      transportCost: null,
      transportCostSource: 'Unknown',
      commissionPercent: 2,
      loadingUnloadingCost: 500,
      packagingCost: 0,
      otherCosts: 0,
    });

    assert.equal(candidate.transportCostKnown, false);
    assert.equal(candidate.transportCost, null);
    assert.ok(candidate.warnings.some((w) => /Transport cost is unknown/i.test(w)));
  });

  it('breaks net-proceeds ties deterministically using fresher and verified records', () => {
    const base = {
      city: 'Lahore',
      district: 'Lahore',
      grade: 'A',
      observedPrice: 3000,
      observedUnitCode: 'maund',
      observedUnitLabel: 'Maund (40 kg)',
      observedUnitBaseKg: 40,
      targetUnitCode: 'maund',
      targetUnitLabel: 'Maund (40 kg)',
      targetUnitBaseKg: 40,
      quantity: 10,
      isStale: false,
      source: 'Bulletin',
      distanceKm: 50,
      transportCost: 2000,
      transportCostSource: 'Stored',
      commissionPercent: 2,
      loadingUnloadingCost: 0,
      packagingCost: 0,
      otherCosts: 0,
    };

    const older = calculateCandidateOption({
      ...base,
      mandiId: 10,
      mandiName: 'Older Mandi',
      observedAt: new Date(Date.now() - 5 * 86400000),
      ageDays: 5,
      verificationStatus: PriceObservationStatus.VERIFIED,
    });

    const fresher = calculateCandidateOption({
      ...base,
      mandiId: 11,
      mandiName: 'Fresher Mandi',
      observedAt: new Date(Date.now() - 1 * 86400000),
      ageDays: 1,
      verificationStatus: PriceObservationStatus.VERIFIED,
    });

    const ranked = rankAndExplainOptions([older, fresher]);
    assert.equal(ranked[0].mandiName, 'Fresher Mandi');
    assert.ok(ranked[0].suitability.score >= 0 && ranked[0].suitability.score <= 100);
  });
});

describe('Price Freshness Classification', () => {
  it('classifies <=2 days as fresh, 3-7 days as aging, and >7 days as stale', () => {
    const fresh = MarketPricesService.classifyFreshness(
      new Date(Date.now() - 1 * 86400000),
    );
    assert.equal(fresh.freshnessLabel, 'fresh');
    assert.equal(fresh.isStale, false);

    const aging = MarketPricesService.classifyFreshness(
      new Date(Date.now() - 5 * 86400000),
    );
    assert.equal(aging.freshnessLabel, 'aging');
    assert.equal(aging.isStale, false);

    const stale = MarketPricesService.classifyFreshness(
      new Date(Date.now() - 12 * 86400000),
    );
    assert.equal(stale.freshnessLabel, 'stale');
    assert.equal(stale.isStale, true);
  });
});
