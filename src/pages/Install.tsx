import { usePWA } from "@/hooks/use-pwa";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, Smartphone, Wifi, WifiOff, Shield, Zap } from "lucide-react";

export default function Install() {
  const { isInstallable, isInstalled, install } = usePWA();

  const features = [
    {
      icon: WifiOff,
      title: "Works Offline",
      description: "Analyze log files even without internet connection",
    },
    {
      icon: Zap,
      title: "Fast & Responsive",
      description: "Native-like performance on any device",
    },
    {
      icon: Shield,
      title: "Secure",
      description: "Your forensic data stays on your device",
    },
    {
      icon: Smartphone,
      title: "Mobile Ready",
      description: "Perfect for field forensics work",
    },
  ];

  if (isInstalled) {
    return (
      <div className="container max-w-2xl mx-auto py-16 px-4">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mb-4">
              <Download className="h-8 w-8 text-success" />
            </div>
            <CardTitle className="text-2xl">App Already Installed!</CardTitle>
            <CardDescription>
              Log Forensics Tool is installed on your device and ready to use.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              You can access the app from your home screen or app drawer.
              All your data syncs automatically when online.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto py-16 px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold mb-4">Install Log Forensics Tool</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Get the full power of our security analysis tool as a native app on your device.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-12">
        {features.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <feature.icon className="h-5 w-5 text-primary" />
                </div>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">{feature.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="text-center">
        <CardHeader>
          <CardTitle>Ready to Install?</CardTitle>
          <CardDescription>
            {isInstallable
              ? "Click the button below to install the app on your device."
              : "Use your browser's menu to add this app to your home screen."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isInstallable ? (
            <Button size="lg" onClick={install} className="gap-2">
              <Download className="h-5 w-5" />
              Install App
            </Button>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                <strong>On iOS:</strong> Tap the Share button, then "Add to Home Screen"
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>On Android:</strong> Tap the menu button, then "Install App" or "Add to Home Screen"
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
