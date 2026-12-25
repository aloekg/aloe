import VariantRow from "@/components/VariantRow";
import { buildVariantRows, type Variant } from "@/lib/variants";

type Props = {
  variants: Variant[];
  currentId: number;
  /** Inside the quick view the other variant replaces this one in the same sheet. */
  inSheet?: boolean;
};

export default function VariantPicker({ variants, currentId, inSheet }: Props) {
  const rows = buildVariantRows(variants, currentId);
  if (rows.length === 0) return null;

  return (
    <div className="space-y-3 mb-5">
      {rows.map(({ attribute, pictured, current, choices }) => (
        <VariantRow
          key={attribute}
          attribute={attribute}
          current={current}
          pictured={pictured}
          inSheet={inSheet}
          choices={choices.map(({ value, variant, selected, exact }) => ({
            value,
            selected,
            exact,
            id: variant.id,
            image: variant.thumbnail_url || variant.image_url,
          }))}
        />
      ))}
    </div>
  );
}
