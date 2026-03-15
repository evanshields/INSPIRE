import { GitBranch } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PipelinePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pipeline</h1>
        <p className="text-muted-foreground text-sm">Loan pipeline and deal tracking</p>
      </div>
      <Card>
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <GitBranch className="size-8 text-muted-foreground" />
          </div>
          <CardTitle>Coming Soon</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground text-sm max-w-md mx-auto">
            Visual pipeline board, deal stages, and automated workflow triggers will be available here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
