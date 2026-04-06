import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { Upload, Camera, ImageIcon, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAnalyzeImage } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";

const BODY_PARTS = ["Skin", "Eye", "Tooth", "Lesion", "Wound", "Nail", "Scalp", "Other"];

export default function Home() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const analyzeMutation = useAnalyzeImage();
  
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [bodyPart, setBodyPart] = useState<string>("Skin");
  const [isDragging, setIsDragging] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (file: File | undefined) => {
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file (JPEG, PNG, etc).",
        variant: "destructive"
      });
      return;
    }

    setSelectedFile(file);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      const result = e.target?.result as string;
      if (!result) return;

      const base64Data = result.split(',')[1];
      
      try {
        const response = await analyzeMutation.mutateAsync({
          data: {
            imageBase64: base64Data,
            bodyPart,
            mimeType: selectedFile.type
          }
        });
        
        setLocation(`/results/${response.id}`);
      } catch (error) {
        toast({
          title: "Analysis Failed",
          description: "There was an error analyzing your image. Please try again.",
          variant: "destructive"
        });
      }
    };
    reader.readAsDataURL(selectedFile);
  };

  return (
    <div className="container max-w-4xl mx-auto py-10 px-4">
      <div className="space-y-6 text-center mb-10">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight font-mono">
          Clinical-Grade Vision Analysis
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Upload an image of a skin concern, eye, tooth, or lesion for advanced AI evaluation.
          Receive detailed heatmaps, confidence scores, and clinical recommendations.
        </p>
      </div>

      <Card className="border-border bg-card/50 backdrop-blur">
        <CardContent className="p-6 md:p-10 space-y-8">
          <div className="flex flex-col md:flex-row gap-6">
            <div className="flex-1 space-y-4">
              <label className="text-sm font-medium">Body Area</label>
              <Select value={bodyPart} onValueChange={setBodyPart}>
                <SelectTrigger data-testid="select-body-part">
                  <SelectValue placeholder="Select body part" />
                </SelectTrigger>
                <SelectContent>
                  {BODY_PARTS.map(part => (
                    <SelectItem key={part} value={part} data-testid={`select-option-${part.toLowerCase()}`}>
                      {part}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1 space-y-4">
              <label className="text-sm font-medium">Capture Method</label>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  className="flex-1 bg-background hover:bg-muted"
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="button-upload-file"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload File
                </Button>
                <Button 
                  variant="outline" 
                  className="flex-1 bg-background hover:bg-muted"
                  onClick={() => cameraInputRef.current?.click()}
                  data-testid="button-use-camera"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Take Photo
                </Button>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
                <input 
                  type="file" 
                  ref={cameraInputRef} 
                  className="hidden" 
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handleFileSelect(e.target.files?.[0])}
                />
              </div>
            </div>
          </div>

          <div 
            className={`border-2 border-dashed rounded-xl overflow-hidden transition-colors flex flex-col items-center justify-center p-6 ${
              isDragging ? "border-primary bg-primary/5" : "border-border bg-background/50 hover:bg-muted/50"
            } ${previewUrl ? "h-auto" : "h-64"}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => !previewUrl && fileInputRef.current?.click()}
          >
            {previewUrl ? (
              <div className="relative w-full max-w-md mx-auto">
                <img 
                  src={previewUrl} 
                  alt="Preview" 
                  className="rounded-lg object-contain w-full max-h-[400px]"
                />
                <Button 
                  variant="secondary" 
                  size="sm" 
                  className="absolute top-2 right-2 opacity-80 hover:opacity-100"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPreviewUrl(null);
                    setSelectedFile(null);
                  }}
                  data-testid="button-clear-image"
                >
                  Clear
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4 text-muted-foreground pointer-events-none">
                <div className="p-4 bg-muted rounded-full">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <div className="text-center space-y-1">
                  <p className="font-medium text-foreground">Drag and drop an image here</p>
                  <p className="text-sm">or click to browse</p>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4">
            <Button 
              size="lg" 
              className="w-full h-14 text-lg font-medium"
              disabled={!selectedFile || analyzeMutation.isPending}
              onClick={handleAnalyze}
              data-testid="button-analyze"
            >
              {analyzeMutation.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  AI is analyzing your image...
                </>
              ) : (
                "Analyze Image"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Alert className="mt-8 bg-muted/30 border-muted text-muted-foreground">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription className="text-xs uppercase tracking-wider font-mono mt-0.5">
          For educational purposes only. Always consult a qualified medical professional for diagnosis and treatment.
        </AlertDescription>
      </Alert>
    </div>
  );
}
