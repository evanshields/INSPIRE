import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Check } from "lucide-react";

const products = [
  {
    title: "Bridge Loans",
    description:
      "Short-term financing for acquisitions, refinancing, or repositioning",
    image: "/assets/product-bridge.png",
    features: [
      "12-24 month terms",
      "Up to 80% LTV",
      "Interest-only payments",
      "Flexible prepayment",
    ],
  },
  {
    title: "Multifamily",
    description:
      "Permanent and bridge financing for apartment buildings and complexes",
    image: "/assets/product-multifamily.png",
    features: [
      "5-30 year terms",
      "Up to 80% LTV",
      "Competitive rates",
      "Interest-only options",
    ],
  },
  {
    title: "Rental Financing",
    description:
      "Long-term financing for single-family rentals and portfolio acquisitions",
    image: "/assets/product-rental.png",
    features: [
      "5-30 year terms",
      "Up to 85% LTV",
      "Portfolio options",
      "Interest-only payments",
    ],
  },
  {
    title: "Ground-Up Construction",
    description:
      "Financing for new development projects from land to completion",
    image: "/assets/product-construction.png",
    features: [
      "12-36 month terms",
      "Up to 90% of costs",
      "Progress-based draws",
      "Interest-only payments",
    ],
  },
  {
    title: "Fix & Flip",
    description: "Funding for property renovation and quick resale",
    image: "/assets/product-flip.png",
    features: [
      "6-18 month terms",
      "Up to 90% of purchase + rehab",
      "Fast closings",
      "Interest-only payments",
    ],
  },
];

export default function LoanProducts() {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <h2 className="font-heading font-normal text-3xl md:text-4xl text-center mb-12">
          Flexible Financing for Every Deal
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {products.map((product, index) => (
            <Card key={index} className="overflow-hidden">
              <div className="aspect-video w-full overflow-hidden bg-muted relative">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover"
                />
              </div>
              <CardHeader>
                <CardTitle className="font-heading font-normal text-2xl">
                  {product.title}
                </CardTitle>
                <CardDescription className="text-base">
                  {product.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-[#0171E2] flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
