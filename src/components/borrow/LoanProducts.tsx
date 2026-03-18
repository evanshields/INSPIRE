import Link from "next/link";
import Image from "next/image";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Check, ArrowRight, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

const guaranteeProducts = [
  {
    title: "Bridge Loans",
    description:
      "Short-term financing for acquisitions, refinancing, or repositioning",
    image: "/assets/product-bridge.png",
    features: [
      "12–24 month terms",
      "Up to 80% LTV",
      "Interest-only payments",
      "Flexible prepayment",
    ],
  },
  {
    title: "Fix & Flip",
    description: "Fast funding for property renovation and resale",
    image: "/assets/product-flip.png",
    features: [
      "6–18 month terms",
      "Up to 90% of purchase + rehab",
      "Fast closings",
      "Interest-only payments",
    ],
  },
  {
    title: "Ground-Up Construction",
    description:
      "Financing for new development projects from land to completion",
    image: "/assets/product-construction.png",
    features: [
      "12–36 month terms",
      "Up to 90% of costs",
      "Progress-based draws",
      "Interest-only payments",
    ],
  },
  {
    title: "DSCR Rental",
    description:
      "Long-term financing for single-family rentals and portfolio acquisitions",
    image: "/assets/product-rental.png",
    features: [
      "5–30 year terms",
      "Up to 85% LTV",
      "Portfolio options",
      "No personal income docs",
    ],
  },
];

const largerDealProducts = [
  {
    title: "Multifamily",
    description:
      "Permanent and bridge financing for apartment buildings and complexes — 5 units and up.",
    image: "/assets/product-multifamily.png",
    features: [
      "Up to $50M",
      "5–30 year terms",
      "Up to 80% LTV",
      "Bridge and permanent options",
      "Interest-only available",
    ],
  },
  {
    title: "Build-to-Rent Communities",
    description:
      "Institutional financing for single-family rental community developments from land to stabilization.",
    image: "/assets/product-btr.png",
    features: [
      "Up to $50M",
      "Construction through permanent",
      "Community-scale underwriting",
      "Progress-based draw schedule",
      "Custom closing timeline",
    ],
  },
];

export default function LoanProducts() {
  return (
    <section className="py-16 md:py-24">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">

        {/* Guarantee products */}
        <h2 className="font-heading font-normal text-3xl md:text-4xl text-center mb-4">
          Flexible Financing for Every Deal
        </h2>
        <p className="text-center text-gray-500 mb-12 max-w-xl mx-auto">
          All products below are eligible for our 28-day close guarantee.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {guaranteeProducts.map((product, index) => (
            <Card key={index} className="overflow-hidden flex flex-col">
              <div className="aspect-video w-full overflow-hidden bg-muted relative">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover"
                />
              </div>
              <CardHeader className="pb-3">
                <CardTitle className="font-heading font-normal text-xl">
                  {product.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {product.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between">
                <ul className="space-y-2 mb-5">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-[#0171E2] flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/apply"
                  className={cn(
                    buttonVariants({ size: "sm", variant: "default" }),
                    "w-full"
                  )}
                >
                  Get Pre-Qualified
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Larger deals separator */}
        <div className="mt-16 mb-10 text-center">
          <p className="text-xs font-semibold tracking-widest uppercase text-gray-400 mb-3">
            Larger Deals
          </p>
          <h3 className="font-heading font-normal text-2xl md:text-3xl mb-3">
            Multifamily & Build-to-Rent
          </h3>
          <p className="text-gray-500 max-w-xl mx-auto text-sm">
            For multifamily and build-to-rent community financing up to $50M, we work directly with institutional capital partners on custom terms. These deals require a consultation — not a form.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {largerDealProducts.map((product, index) => (
            <Card key={index} className="border-2 border-gray-100 flex flex-col overflow-hidden">
              <div className="aspect-video w-full overflow-hidden bg-muted relative">
                <Image
                  src={product.image}
                  alt={product.title}
                  fill
                  className="object-cover"
                />
              </div>
              <CardHeader className="pb-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0171E2] bg-blue-50 px-2.5 py-1 rounded-full w-fit mb-2">
                  Up to $50M
                </div>
                <CardTitle className="font-heading font-normal text-xl">
                  {product.title}
                </CardTitle>
                <CardDescription className="text-sm">
                  {product.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col justify-between">
                <ul className="space-y-2 mb-5">
                  {product.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-[#0171E2] flex-shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/schedule-call"
                  className={cn(
                    buttonVariants({ size: "sm", variant: "outline" }),
                    "w-full"
                  )}
                >
                  <Phone className="mr-1.5 h-4 w-4" />
                  Schedule a Consultation
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>

      </div>
    </section>
  );
}
