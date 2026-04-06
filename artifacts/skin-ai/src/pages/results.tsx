import { useParams } from "wouter";
import { AlertCircle, FileText, CheckCircle2, ChevronRight, ActivitySquare, Share2, Activity, Scan, Palette, Layers, GitFork, Move } from "lucide-react";
import { useGetAnalysis } from "@workspace/api-client-react";
import type { AbcdeAnalysis, ColorProfile, TextureAnalysis, SymmetryAnalysis } from "@workspace/api-client-react";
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

function AbcdePanel({ data }: { data: AbcdeAnalysis }) {
  const getScoreColor = (score: number) => {
    if (score > 6) return "bg-red-500";
    if (score >= 4) return "bg-yellow-500";
    return "bg-green-500";
  };

  const getTotalScoreColor = (score: number) => {
    if (score > 30) return "bg-red-500";
    if (score >= 20) return "bg-yellow-500";
    return "bg-green-500";
  };

  return (
    <Card className="border-border bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Scan className="h-5 w-5 text-primary" />
          ABCDE Dermoscopy Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono bg-muted/50">A</Badge>
                <span className="font-medium text-sm">Asymmetry</span>
              </div>
              <span className="text-sm font-mono">{data.asymmetry.score.toFixed(1)}/10</span>
            </div>
            <Progress value={data.asymmetry.score * 10} className={`h-1.5 [&>div]:${getScoreColor(data.asymmetry.score)}`} />
            <p className="text-xs text-muted-foreground">{data.asymmetry.description}</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono bg-muted/50">B</Badge>
                <span className="font-medium text-sm">Border</span>
              </div>
              <span className="text-sm font-mono">{data.border.score.toFixed(1)}/10</span>
            </div>
            <Progress value={data.border.score * 10} className={`h-1.5 [&>div]:${getScoreColor(data.border.score)}`} />
            <p className="text-xs text-muted-foreground">{data.border.description}</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono bg-muted/50">C</Badge>
                <span className="font-medium text-sm">Color</span>
              </div>
              <span className="text-sm font-mono">{data.color.score.toFixed(1)}/10</span>
            </div>
            <Progress value={data.color.score * 10} className={`h-1.5 [&>div]:${getScoreColor(data.color.score)}`} />
            <div className="flex items-center gap-2 mt-1">
              {data.color.colorsPresent.map((c, i) => (
                <Badge key={i} variant="outline" className="text-[10px] px-1.5 py-0 h-4 bg-background/50">{c}</Badge>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{data.color.description}</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono bg-muted/50">D</Badge>
                <span className="font-medium text-sm">Diameter</span>
              </div>
              <span className="text-sm font-mono">
                {data.diameter.estimatedMm !== null ? `~${data.diameter.estimatedMm}mm` : 'N/A'}
              </span>
            </div>
            {data.diameter.concerningSize && (
              <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px] uppercase">Concerning Size</Badge>
            )}
            <p className="text-xs text-muted-foreground">{data.diameter.description}</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono bg-muted/50">E</Badge>
                <span className="font-medium text-sm">Evolution</span>
              </div>
            </div>
            <ul className="list-disc list-inside text-xs text-muted-foreground pl-4 space-y-1">
              {data.evolution.riskIndicators.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">{data.evolution.description}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-border/50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Total Risk Score</span>
            <span className="text-lg font-mono font-bold">{data.totalScore.toFixed(1)} / 50</span>
          </div>
          <Progress value={(data.totalScore / 50) * 100} className={`h-2.5 mb-3 [&>div]:${getTotalScoreColor(data.totalScore)}`} />
          <p className="text-sm text-foreground/90">{data.interpretation}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function ColorProfilePanel({ data }: { data: ColorProfile }) {
  const getUniformityColor = (val: number) => {
    if (val > 70) return "bg-green-500";
    if (val >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <Card className="border-border bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Palette className="h-5 w-5 text-primary" />
          Color Distribution Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="h-4 w-full flex rounded-full overflow-hidden bg-muted">
          {data.dominantColors.map((color, i) => (
            <div 
              key={i} 
              style={{ width: `${color.percentage}%`, backgroundColor: color.hexApprox }} 
              className="h-full"
              title={`${color.color} (${color.percentage}%)`}
            />
          ))}
        </div>

        <div className="space-y-3">
          {data.dominantColors.map((color, i) => (
            <div key={i} className="flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-3">
                <div 
                  className="w-4 h-4 rounded-full shadow-sm border border-border/50 shrink-0" 
                  style={{ backgroundColor: color.hexApprox }}
                />
                <div>
                  <span className="font-medium">{color.color}</span>
                  <p className="text-xs text-muted-foreground line-clamp-1">{color.clinicalMeaning}</p>
                </div>
              </div>
              <span className="font-mono text-xs">{color.percentage.toFixed(1)}%</span>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-border/50">
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Uniformity</span>
            <span className="text-sm font-mono font-bold">{data.uniformity.toFixed(1)}%</span>
          </div>
          <Progress value={data.uniformity} className={`h-2 mb-3 [&>div]:${getUniformityColor(data.uniformity)}`} />
          <p className="text-sm text-foreground/90">{data.clinicalColorSummary}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function TexturePanel({ data }: { data: TextureAnalysis }) {
  const getRoughnessColor = (val: number) => {
    if (val > 70) return "bg-red-500";
    if (val >= 40) return "bg-yellow-500";
    return "bg-green-500";
  };

  return (
    <Card className="border-border bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Layers className="h-5 w-5 text-primary" />
          Texture Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">Primary Texture</span>
            <Badge className="text-sm px-3 py-1 bg-primary/20 text-primary border-primary/30 uppercase">{data.primaryTexture}</Badge>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center text-sm">
            <span className="font-medium">Roughness</span>
            <span className="font-mono">{data.roughnessScore.toFixed(1)}/100</span>
          </div>
          <Progress value={data.roughnessScore} className={`h-2 [&>div]:${getRoughnessColor(data.roughnessScore)}`} />
        </div>

        <div className="space-y-2">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">Surface Features</span>
          <div className="flex flex-wrap gap-2">
            {data.surfaceFeatures.map((f, i) => (
              <Badge key={i} variant="outline" className="bg-background/50 text-xs">{f}</Badge>
            ))}
          </div>
        </div>

        <div className="bg-muted/30 border border-muted rounded-lg p-4">
          <p className="text-sm text-foreground/90">{data.clinicalInterpretation}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SymmetryPanel({ data }: { data: SymmetryAnalysis }) {
  const getSymmetryColor = (val: number) => {
    if (val > 70) return "bg-green-500";
    if (val >= 40) return "bg-yellow-500";
    return "bg-red-500";
  };
  
  const overallColor = getSymmetryColor(data.overallSymmetry);
  const overallTextColor = data.overallSymmetry > 70 ? "text-green-500" : (data.overallSymmetry >= 40 ? "text-yellow-500" : "text-red-500");

  return (
    <Card className="border-border bg-card/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <GitFork className="h-5 w-5 text-primary" />
          Symmetry Analysis
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-start justify-between">
          <div className="space-y-4 flex-1 pr-6 border-r border-border/50">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Horizontal</span>
                <span className="font-mono">{data.horizontalSymmetry.toFixed(1)}%</span>
              </div>
              <Progress value={data.horizontalSymmetry} className={`h-1.5 [&>div]:${getSymmetryColor(data.horizontalSymmetry)}`} />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Vertical</span>
                <span className="font-mono">{data.verticalSymmetry.toFixed(1)}%</span>
              </div>
              <Progress value={data.verticalSymmetry} className={`h-1.5 [&>div]:${getSymmetryColor(data.verticalSymmetry)}`} />
            </div>
          </div>
          
          <div className="flex flex-col items-center justify-center pl-6 min-w-[100px]">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Overall</span>
            <div className={`text-3xl font-mono font-bold ${overallTextColor}`}>
              {data.overallSymmetry.toFixed(0)}<span className="text-lg">%</span>
            </div>
          </div>
        </div>

        {data.isConcerning && (
          <div className="flex items-center justify-center mt-2">
            <Badge className="bg-red-500/20 text-red-400 border-red-500/30 px-3 py-1.5 uppercase text-xs font-semibold w-full justify-center">
              Asymmetric - Concerning
            </Badge>
          </div>
        )}

        <div className="bg-muted/30 border border-muted rounded-lg p-4">
          <p className="text-sm text-foreground/90">{data.interpretation}</p>
        </div>
      </CardContent>
    </Card>
  );
}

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

          {analysis.abcdeAnalysis && <AbcdePanel data={analysis.abcdeAnalysis} />}
          {analysis.colorProfile && <ColorProfilePanel data={analysis.colorProfile} />}
          {analysis.textureAnalysis && <TexturePanel data={analysis.textureAnalysis} />}
          {analysis.symmetryAnalysis && <SymmetryPanel data={analysis.symmetryAnalysis} />}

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
