import { HeatmapRegion } from "@workspace/api-client-react/src/generated/api.schemas";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface HeatmapImageProps {
  imageBase64: string;
  regions: HeatmapRegion[];
}

export function HeatmapImage({ imageBase64, regions }: HeatmapImageProps) {
  const getColorForIntensity = (intensity: number) => {
    if (intensity >= 0.7) return "rgba(255, 0, 0, {opacity})"; // High - Red
    if (intensity >= 0.4) return "rgba(255, 165, 0, {opacity})"; // Medium - Orange/Yellow
    return "rgba(0, 100, 255, {opacity})"; // Low - Blue
  };

  const getBorderColorForIntensity = (intensity: number) => {
    if (intensity >= 0.7) return "rgb(255, 0, 0)";
    if (intensity >= 0.4) return "rgb(255, 165, 0)";
    return "rgb(0, 100, 255)";
  };

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-border bg-black aspect-square md:aspect-auto md:h-[500px] flex items-center justify-center">
      <img
        src={`data:image/jpeg;base64,${imageBase64}`}
        alt="Analyzed Medical Image"
        className="max-h-full max-w-full object-contain"
        data-testid="img-analysis-original"
      />
      <div className="absolute inset-0 pointer-events-none">
        {/* We need to map the relative positions to the actual rendered image size.
            If the image has object-fit: contain, absolute positioning % values on the container
            might not perfectly align with the image itself. 
            For best results given the constraints, we'll position over the whole container but
            in a real app we'd measure the actual image bounds or use SVG viewbox.
            To improve this, we can wrap the img in a relative container that fits it exactly.
        */}
      </div>
      
      {/* Exact overlay container */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <div className="relative h-full w-full">
          <img 
            src={`data:image/jpeg;base64,${imageBase64}`}
            className="w-full h-full object-contain opacity-0"
            alt=""
          />
          <div className="absolute inset-0 pointer-events-auto">
             {regions.map((region, i) => (
                <Tooltip key={i}>
                  <TooltipTrigger asChild>
                    <div
                      className="absolute rounded border-2 transition-all hover:brightness-125 cursor-help"
                      style={{
                        left: `${region.x * 100}%`,
                        top: `${region.y * 100}%`,
                        width: `${region.width * 100}%`,
                        height: `${region.height * 100}%`,
                        backgroundColor: getColorForIntensity(region.intensity).replace('{opacity}', (region.intensity * 0.5).toString()),
                        borderColor: getBorderColorForIntensity(region.intensity),
                      }}
                      data-testid={`heatmap-region-${i}`}
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="font-semibold text-sm">{region.label}</p>
                    <p className="text-xs opacity-80">Intensity: {(region.intensity * 100).toFixed(0)}%</p>
                  </TooltipContent>
                </Tooltip>
              ))}
          </div>
        </div>
      </div>
    </div>
  );
}
