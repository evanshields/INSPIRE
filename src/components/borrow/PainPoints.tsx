import { Card, CardContent } from "@/components/ui/card";
import { Clock, TrendingDown, Scale } from "lucide-react";

const painPoints = [
  {
    icon: Clock,
    title: "30-45 Day Closings. Unpredictable Approvals.",
    description:
      "Traditional banks move at their own pace—not yours. By the time they make a decision, the deal is gone and your competitor has already closed.",
  },
  {
    icon: TrendingDown,
    title: "Watching Deals Slip Away. Losing to Faster Competitors.",
    description:
      "Every day you wait is a day your competitor can act. The frustration of losing deals you could have won—deals you were ready for—is exhausting.",
  },
  {
    icon: Scale,
    title: "One Lender. One Set of Guidelines. One Chance to Say No.",
    description:
      "Most lenders are locked into their own credit box. If your deal doesn't fit their template, you're out — regardless of how strong it is. You deserve a capital advisor who shops the full market for you.",
  },
];

export default function PainPoints() {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <h2 className="font-heading font-normal text-3xl md:text-4xl text-center mb-12">
          Why Traditional Lenders Are Holding You Back
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {painPoints.map((point, index) => (
            <Card key={index}>
              <CardContent className="p-6 md:p-8">
                <div className="flex items-start gap-4 mb-4">
                  <div className="flex-shrink-0 w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                    <point.icon className="h-6 w-6 text-red-500" />
                  </div>
                </div>
                <h3 className="font-heading font-normal text-xl mb-3">
                  {point.title}
                </h3>
                <p className="text-muted-foreground">{point.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
