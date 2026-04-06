import { useParams } from "wouter";
import { AlertCircle, FileText, CheckCircle2, ChevronRight, ActivitySquare, Share2 } from "lucide-react";
import { useGetAnalysis } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { HeatmapImage } from "@/components/heatmap-image";
import { Chatbot } from "@/components/chatbot";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";

const SEVERITY_COLORS = {
  none: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  low: "bg-green-500/20 text-green-400 border-green-500/30",
  medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  critical: "bg-red-500/20 text-red-400 border-red-500/30",
};

export default function Results() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  
  const { data: analysis, isLoading, error } = useGetAnalysis(id);

  if (isLoading) {
    return (
      <div className="container max-w-7xl mx-auto py-8 px-4 space-y-8">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <Skeleton className="aspect-square md:aspect-video w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-8">
            <Skeleton className="h-96 w-full rounded-xl" />
            <Skeleton className="h-[500px] w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div className="container py-20 text-center">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
        <h2 className="text-2xl font-bold mb-2">Analysis Not Found</h2>
        <p className="text-muted-foreground">The requested analysis could not be loaded.</p>
      </div>
    );
  }

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-mono flex items-center gap-3">
            Analysis Report
            <Badge variant="outline" className="font-sans ml-2 text-primary border-primary/30">
              {analysis.bodyPart}
            </Badge>
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Generated on {new Date(analysis.createdAt).toLocaleString()}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-card border border-border rounded-lg px-4 py-2">
            <span className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Overall Risk</span>
            <Badge className={`${SEVERITY_COLORS[analysis.overallRisk as keyof typeof SEVERITY_COLORS]} uppercase`} data-testid="badge-overall-risk">
              {analysis.overallRisk}
            </Badge>
          </div>
          <Button variant="outline" size="icon" title="Share Report">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 xl:col-span-8 space-y-8">
          <Card className="border-border overflow-hidden bg-card/50">
            <div className="p-1 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-mono text-muted-foreground uppercase tracking-wider">
                <ActivitySquare className="h-3 w-3" /> Heatmap Visualization
              </div>
            </div>
            <HeatmapImage 
              imageBase64={analysis.imageBase64} 
              regions={analysis.heatmapRegions} 
            />
          </Card>

          <Card className="border-border bg-card/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                Clinical Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90">
                <p className="text-lg leading-relaxed">{analysis.summary}</p>
              </div>
              
              <div className="bg-muted/30 border border-muted rounded-lg p-5">
                <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-3">Detailed Findings</h4>
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {analysis.detailedExplanation.split('\n').map((paragraph, idx) => (
                    <p key={idx}>{paragraph}</p>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-mono text-xs uppercase tracking-wider text-muted-foreground mb-4">Recommended Actions</h4>
                <ul className="space-y-3">
                  {analysis.actionableSteps.map((step, idx) => (
                    <li key={idx} className="flex gap-3 bg-background border border-border p-3 rounded-md items-start">
                      <CheckCircle2 className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                      <span className="text-sm">{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 space-y-8">
          <Card className="border-border bg-card/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Detected Conditions</CardTitle>
              <CardDescription>AI confidence and severity metrics</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {analysis.conditions.map((condition, idx) => (
                <div key={idx} className="space-y-3 border-b border-border/50 pb-5 last:border-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold leading-none">{condition.name}</h4>
                        {condition.icdCode && (
                          <Badge variant="outline" className="text-[10px] px-1.5 h-4 bg-muted/50">
                            {condition.icdCode}
                          </Badge>
                        )}
                      </div>
                      <Badge className={`text-[10px] h-4 px-1.5 uppercase ${SEVERITY_COLORS[condition.severity as keyof typeof SEVERITY_COLORS]}`}>
                        {condition.severity}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-mono font-bold text-primary">
                        {condition.confidence}%
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Confidence</div>
                    </div>
                  </div>
                  
                  <Progress value={condition.confidence} className="h-1.5 bg-muted" />
                  
                  <div className="text-sm text-foreground/80 leading-relaxed mt-2">
                    {condition.description}
                  </div>
                  
                  <div className="bg-background/80 border border-border rounded p-3 text-sm mt-2">
                    <strong className="text-xs uppercase tracking-wider text-muted-foreground block mb-1">Recommendation</strong>
                    {condition.recommendation}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {analysis.conversationId && (
             <Chatbot conversationId={analysis.conversationId} />
          )}
        </div>
      </div>
    </div>
  );
}
