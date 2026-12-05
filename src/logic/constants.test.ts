import {
  features,
  featureToLetterLookup,
  limitedFeatures,
  unlimitedFeatures,
  excludedFeatures,
} from "./features";

describe("constants", () => {
  test("featureToLetterLookup should have one entry for each feature in features", () => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const featureKeys = Object.keys(features) as (keyof typeof features)[];
    featureKeys.forEach((feature) => {
      expect(featureToLetterLookup).toHaveProperty(features[feature]);
    });
  });

  test("featureToLetterLookup should not have extra entries not in features", () => {
    const featureValues = Object.values(features);
    Object.keys(featureToLetterLookup).forEach((key) => {
      expect(featureValues).toContain(key);
    });
  });

  test("the unlimited and limited features (minus excluded features) should combine to equal all features", () => {
    const reconstructedFeatures = [
      ...limitedFeatures,
      ...unlimitedFeatures,
      ...excludedFeatures,
    ];

    expect(Object.values(features)).toStrictEqual(
      expect.arrayContaining(reconstructedFeatures),
    );
    expect(reconstructedFeatures).toStrictEqual(
      expect.arrayContaining(Object.values(features)),
    );

    excludedFeatures.forEach((excludedFeature) => {
      expect(unlimitedFeatures).not.toContain(excludedFeature);
      expect(limitedFeatures).not.toContain(excludedFeature);
    });
  });
});
