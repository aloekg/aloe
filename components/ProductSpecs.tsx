import { buildVariantRows, specsOf, type Variant } from "@/lib/variants";

type Props = {
  options: unknown;
  /** The group the picker above shows: what it already says is not repeated here. */
  variants: Variant[];
  currentId: number;
};

export default function ProductSpecs({ options, variants, currentId }: Props) {
  const inPicker = buildVariantRows(variants, currentId).map((r) => r.attribute);
  const specs = specsOf(options, inPicker);
  if (specs.length === 0) return null;

  return (
    <dl className="mb-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
      {specs.map(([attribute, value]) => (
        <div key={attribute} className="contents">
          <dt className="text-gray-500">{attribute}</dt>
          <dd className="text-gray-900">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
