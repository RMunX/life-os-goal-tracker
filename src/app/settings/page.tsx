"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Save, RefreshCw, Link2, Unlink, Upload, AlertTriangle, CheckCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { useSettings, useUpdateSettings, useIntegrations, useWhoopSync } from "@/hooks/use-goals";
import { categoryLabel, categoryIcon } from "@/lib/utils";

const CATEGORIES = ["LIFE", "FINANCE", "CAREER", "PRODUCTIVITY", "HEALTH", "RELATIONSHIP"];

function SettingsContent() {
  const searchParams = useSearchParams();
  const defaultTab = searchParams.get("tab") ?? "general";
  const whoopSuccess = searchParams.get("success") === "whoop";
  const whoopError = searchParams.get("error");

  const { data: settings, isLoading: settingsLoading } = useSettings();
  const { data: integrations, isLoading: intLoading } = useIntegrations();
  const updateSettings = useUpdateSettings();
  const whoopSync = useWhoopSync();

  const [weights, setWeights] = useState<Record<string, number>>({
    LIFE: 17, FINANCE: 17, CAREER: 17, PRODUCTIVITY: 17, HEALTH: 16, RELATIONSHIP: 16,
  });
  const [influence, setInfluence] = useState(0.3);
  const [emailNotifs, setEmailNotifs] = useState(false);
  const [notifEmail, setNotifEmail] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      const w = settings.categoryWeights as Record<string, number>;
      if (w) setWeights(w);
      setInfluence(settings.ownMetricInfluence ?? 0.3);
      setEmailNotifs(settings.emailNotifications ?? false);
      setNotifEmail(settings.notificationEmail ?? "");
    }
  }, [settings]);

  const totalWeight = Object.values(weights).reduce((s, v) => s + v, 0);
  const weightValid = Math.abs(totalWeight - 100) < 0.01;

  const handleSaveGeneral = async () => {
    if (!weightValid) return;
    await updateSettings.mutateAsync({
      categoryWeights: weights,
      ownMetricInfluence: influence,
      emailNotifications: emailNotifs,
      notificationEmail: notifEmail || null,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleWhoopConnect = async () => {
    const res = await fetch("/api/integrations/whoop/auth", { method: "POST" });
    const { url } = await res.json();
    window.location.href = url;
  };

  const whoopIntegration = (integrations as Array<{ provider: string; status: string; lastSyncAt: string | null }> | undefined)?.find(
    (i) => i.provider === "WHOOP"
  );

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-sm text-muted-foreground">Configure your goal tracking preferences</p>
        </div>

        {whoopSuccess && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
            <CheckCircle className="h-4 w-4 shrink-0" />
            WHOOP connected successfully!
          </div>
        )}
        {whoopError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Failed to connect WHOOP: {whoopError}
          </div>
        )}

        <Tabs defaultValue={defaultTab}>
          <TabsList>
            <TabsTrigger value="general">General</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="export">Export</TabsTrigger>
          </TabsList>

          {/* General */}
          <TabsContent value="general" className="space-y-6 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Category Weights</CardTitle>
                <CardDescription>
                  Determines how much each life area contributes to your Life Score.
                  Must sum to 100 (currently: {totalWeight.toFixed(0)}).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {CATEGORIES.map((cat) => (
                  <div key={cat} className="flex items-center gap-4">
                    <div className="w-36 flex items-center gap-2">
                      <span>{categoryIcon(cat)}</span>
                      <span className="text-sm">{categoryLabel(cat)}</span>
                    </div>
                    <Slider
                      min={0}
                      max={50}
                      step={1}
                      value={[weights[cat] ?? 0]}
                      onValueChange={([v]) =>
                        setWeights((prev) => ({ ...prev, [cat]: v }))
                      }
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={weights[cat] ?? 0}
                      onChange={(e) =>
                        setWeights((prev) => ({
                          ...prev,
                          [cat]: parseFloat(e.target.value) || 0,
                        }))
                      }
                      className="w-16 h-8 text-sm text-center"
                    />
                  </div>
                ))}

                {!weightValid && (
                  <p className="text-sm text-red-400">
                    Weights must sum to exactly 100 (currently {totalWeight.toFixed(1)})
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Score Calculation</CardTitle>
                <CardDescription>
                  How much own metrics influence parent goal scores when children exist.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-4">
                  <span className="text-sm w-48">Own Metric Influence</span>
                  <Slider
                    min={0}
                    max={1}
                    step={0.05}
                    value={[influence]}
                    onValueChange={([v]) => setInfluence(v)}
                    className="flex-1"
                  />
                  <span className="text-sm w-12 text-right">{(influence * 100).toFixed(0)}%</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Notifications</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Email Notifications</Label>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Receive weekly progress reports
                    </p>
                  </div>
                  <Switch
                    checked={emailNotifs}
                    onCheckedChange={setEmailNotifs}
                  />
                </div>
                {emailNotifs && (
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={notifEmail}
                      onChange={(e) => setNotifEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Button onClick={handleSaveGeneral} disabled={!weightValid || updateSettings.isPending}>
              {saved ? (
                <><CheckCircle className="h-4 w-4 mr-2" />Saved!</>
              ) : updateSettings.isPending ? (
                "Saving…"
              ) : (
                <><Save className="h-4 w-4 mr-2" />Save Settings</>
              )}
            </Button>
          </TabsContent>

          {/* Integrations */}
          <TabsContent value="integrations" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">WHOOP</CardTitle>
                <CardDescription>
                  Sync recovery score, HRV, sleep, and strain automatically.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    {whoopIntegration?.status === "CONNECTED" ? (
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-green-500" />
                        <span className="text-sm">Connected</span>
                        {whoopIntegration.lastSyncAt && (
                          <span className="text-xs text-muted-foreground">
                            · Last sync: {new Date(whoopIntegration.lastSyncAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-2 rounded-full bg-zinc-500" />
                        <span className="text-sm text-muted-foreground">Not connected</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {whoopIntegration?.status === "CONNECTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => whoopSync.mutate()}
                        disabled={whoopSync.isPending}
                      >
                        <RefreshCw className={`h-3.5 w-3.5 mr-1 ${whoopSync.isPending ? "animate-spin" : ""}`} />
                        Sync Now
                      </Button>
                    )}
                    <Button size="sm" onClick={handleWhoopConnect}>
                      <Link2 className="h-3.5 w-3.5 mr-1" />
                      {whoopIntegration?.status === "CONNECTED" ? "Reconnect" : "Connect"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Apple Health</CardTitle>
                <CardDescription>
                  Upload health data via JSON export from the Apple Health app or iOS Shortcuts.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Since Apple Health has no cloud API, export your data and upload it here.
                    Expected format: <code className="text-xs bg-white/10 px-1 rounded">
                      {"{ metrics: [{ key, value, unit?, recordedAt }] }"}
                    </code>
                  </p>
                  <AppleHealthUpload />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Export */}
          <TabsContent value="export" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Data Export</CardTitle>
                <CardDescription>Download all your goal and metric data.</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" onClick={async () => {
                  const res = await fetch("/api/goals");
                  const data = await res.json();
                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `goals-export-${new Date().toISOString().split("T")[0]}.json`;
                  a.click();
                }}>
                  <Upload className="h-4 w-4 mr-2" />
                  Export Goals JSON
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function AppleHealthUpload() {
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setResult(null);

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await fetch("/api/integrations/apple/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      setResult(res.ok ? `Synced ${json.synced} records` : `Error: ${json.error}`);
    } catch {
      setResult("Failed to parse file");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <label className="cursor-pointer">
          <span className={`inline-flex items-center gap-2 px-3 py-2 rounded-md text-sm border border-white/10 bg-white/5 hover:bg-white/10 transition-colors ${uploading ? "opacity-50 pointer-events-none" : ""}`}>
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading…" : "Upload JSON"}
          </span>
          <input
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFile}
            disabled={uploading}
          />
        </label>
        {result && (
          <span className={`text-sm ${result.startsWith("Error") ? "text-red-400" : "text-green-400"}`}>
            {result}
          </span>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center"><div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
