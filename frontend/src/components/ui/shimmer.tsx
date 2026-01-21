import { cn } from "@/lib/utils";

interface ShimmerProps {
  className?: string;
  variant?: "default" | "table-row" | "card";
}

export const Shimmer = ({ className, variant = "default" }: ShimmerProps) => {
  const variantClasses = {
    default: "h-4 rounded",
    "table-row": "h-12 rounded",
    card: "h-32 rounded-lg",
  };

  return (
    <div
      className={cn("shimmer-animation", variantClasses[variant], className)}
      style={{
        background: "linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)",
        backgroundSize: "200% 100%",
      }}
    />
  );
};

export const TableRowShimmer = ({ columns = 7 }: { columns?: number }) => {
  return (
    <tr className="animate-pulse">
      {Array.from({ length: columns }).map((_, index) => (
        <td key={index} className="px-6 py-4">
          <div className="h-4 bg-gray-200 rounded w-full" />
        </td>
      ))}
    </tr>
  );
};

export const ShimmerCard = () => {
  return (
    <div className="p-6 space-y-4">
      <div className="h-6 bg-gray-200 rounded w-3/4" />
      <div className="h-4 bg-gray-200 rounded w-full" />
      <div className="h-4 bg-gray-200 rounded w-5/6" />
    </div>
  );
};

