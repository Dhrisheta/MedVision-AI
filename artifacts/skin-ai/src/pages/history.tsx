import { useListAnalysisHistory, useGetAnalysisStats } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Activity, ArrowRight, BarChart3, Clock, AlertTriangle, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

const SEVERITY_COLORS = {
  none: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  low: "bg-green-500/20 text-green-400 border-green-500/30",
  medium: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  high: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  critical: "bg-red-500/20 text-red-400 border-red-500/30",
};

const CHART_COLORS = {
  none: "#6b7280",
  low: "#22c55e",
  medium: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
};

export default function History() {
  const { data: history, isLoading: historyLoading } = useListAnalysisHistory();
  const { data: stats, isLoading: statsLoading } = useGetAnalysisStats();

  const riskData = stats ? Object.entries(stats.byRisk).map(([name, value]) => ({ name, value })) : [];
  const bodyPartData = stats ? Object.entries(stats.byBodyPart).map(([name, value]) => ({ name, value })) : [];

  return (
    <div className="container max-w-7xl mx-auto py-10 px-4 space-y-10">
      <div>
        <h1 className="text-3xl font-bold font-mono tracking-tight mb-2">History & Insights</h1>
        <p className="text-muted-foreground">Review your past analyses and overall metrics.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50 border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Total Analyses</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-10 w-20" />
            ) : (
              <div className="text-4xl font-bold font-mono text-foreground">{stats?.totalAnalyses || 0}</div>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-card/50 border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Recent (30d)</CardTitle>
            <Clock className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Skeleton className="h-10 w-20" />
            ) : (
              <div className="text-4xl font-bold font-mono text-foreground">{stats?.recentCount || 0}</div>
            )}
          </CardContent>
        </Card>
        
        <Card className="bg-card/50 border-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">High Risk</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
             {statsLoading ? (
              <Skeleton className="h-10 w-20" />
            ) : (
              <div className="text-4xl font-bold font-mono text-orange-500">
                {(stats?.byRisk.high || 0) + (stats?.byRisk.critical || 0)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              Risk Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {statsLoading ? (
              <Skeleton className="h-full w-full" />
            ) : riskData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {riskData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={CHART_COLORS[entry.name as keyof typeof CHART_COLORS] || CHART_COLORS.none} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Body Parts Analyzed
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
             {statsLoading ? (
              <Skeleton className="h-full w-full" />
            ) : bodyPartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bodyPartData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                  <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" width={80} />
                  <RechartsTooltip
                    cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                  />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <h2 className="text-2xl font-bold font-mono tracking-tight">Recent Scans</h2>
        {historyLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
          </div>
        ) : history?.length === 0 ? (
          <Card className="bg-card/50 border-border border-dashed p-10 text-center text-muted-foreground">
            No analyses found. Head to the home page to start your first analysis.
          </Card>
        ) : (
          <div className="space-y-3">
            {history?.map((item) => (
              <Link key={item.id} href={`/results/${item.id}`}>
                <Card className="bg-card/50 border-border hover:border-primary/50 hover:bg-card transition-all cursor-pointer group">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                      <div className="hidden sm:flex h-12 w-12 rounded-full bg-muted items-center justify-center">
                        <Activity className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <div className="flex items-center gap-3 mb-1">
                          <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                            {item.bodyPart} Analysis
                          </h3>
                          <Badge variant="outline" className="text-xs h-5 px-1.5 font-normal text-muted-foreground border-border">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground truncate max-w-[300px] md:max-w-md">
                          {item.topCondition || "No significant conditions detected"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge className={`uppercase text-[10px] tracking-wider h-6 px-2 ${SEVERITY_COLORS[item.overallRisk as keyof typeof SEVERITY_COLORS]}`}>
                        {item.overallRisk}
                      </Badge>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
