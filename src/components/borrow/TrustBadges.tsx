import { Clock, ShieldCheck, FileText } from "lucide-react";

const badges = [
  { icon: Clock, text: "Close in 28 Days or $1,000" },
  { icon: ShieldCheck, text: "No Tax Returns Required" },
  { icon: FileText, text: "Term Sheet in 48 Hours" },
];

export default function TrustBadges() {
  return (
    <section className="py-8 md:py-12 bg-gray-50">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
          {badges.map((badge, index) => (
            <div
              key={index}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#0171E2] text-white rounded-md shadow-sm"
            >
              <badge.icon className="h-5 w-5" />
              <span className="font-medium">{badge.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
