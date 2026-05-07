import { useState, useEffect } from "react";
import { api, type EngineSettings } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Trash2, Save, Cpu } from "lucide-react";

interface EngineSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EngineSettingsDialog({ open, onOpenChange }: EngineSettingsDialogProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<EngineSettings>({
    engine: "groq",
    groq_keys: [""],
    ollama_url: "http://127.0.0.1:11434/api/generate",
    ollama_model: "llama3"
  });

  useEffect(() => {
    let isMounted = true;
    const fetchSettings = async () => {
      if (open) {
        setLoading(true);
        try {
          const data = await api.getEngineSettings();
          if (isMounted) setSettings(data);
        } finally {
          if (isMounted) setLoading(false);
        }
      }
    };
    
    // Call async to avoid synchronous setState warning
    void fetchSettings();
    
    return () => { isMounted = false; };
  }, [open]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateEngineSettings(settings);
      onOpenChange(false);
    } catch (e) {
      alert("Gagal menyimpan pengaturan: " + (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px] brutalist-border rounded-none">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-mono uppercase tracking-widest text-lg">
            <Cpu className="size-5" /> Engine Settings
          </DialogTitle>
          <DialogDescription className="text-xs">
            Atur kunci API Groq untuk fallback atau ganti ke Ollama untuk grading offline.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-10 text-center text-sm font-mono animate-pulse">Loading settings...</div>
        ) : (
          <div className="space-y-6 py-4">
            <div className="space-y-2">
              <Label className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">Aktifkan Engine</Label>
              <Select 
                value={settings.engine} 
                onValueChange={(val) => setSettings({...settings, engine: val})}
              >
                <SelectTrigger className="brutalist-border font-mono w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="groq" className="font-mono">Groq (Cloud - Llama 3.3)</SelectItem>
                  <SelectItem value="ollama" className="font-mono">Ollama (Localhost Offline)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <Label className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                <span>Multi API-Key Groq (Fallback)</span>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="h-6 text-[10px] px-2 brutalist-border"
                  onClick={() => setSettings({...settings, groq_keys: [...settings.groq_keys, ""]})}
                >
                  <Plus className="size-3 mr-1" /> Tambah Key
                </Button>
              </Label>
              <div className="space-y-2 max-h-[150px] overflow-y-auto pr-1">
                {settings.groq_keys.map((key, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Input 
                      value={key} 
                      onChange={(e) => {
                        const newKeys = [...settings.groq_keys];
                        newKeys[idx] = e.target.value;
                        setSettings({...settings, groq_keys: newKeys});
                      }}
                      placeholder="gsk_..."
                      className="font-mono text-xs h-8 brutalist-border"
                    />
                    {settings.groq_keys.length > 1 && (
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 shrink-0 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                        onClick={() => {
                          const newKeys = settings.groq_keys.filter((_, i) => i !== idx);
                          setSettings({...settings, groq_keys: newKeys});
                        }}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground">Sistem otomatis beralih ke key berikutnya jika terkena Rate Limit (413/429).</p>
            </div>

            <div className="space-y-4 pt-4 border-t border-border">
              <div className="space-y-2">
                <Label className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">Ollama URL Endpoint</Label>
                <Input 
                  value={settings.ollama_url}
                  onChange={(e) => setSettings({...settings, ollama_url: e.target.value})}
                  className="font-mono text-xs brutalist-border"
                  placeholder="http://127.0.0.1:11434/api/generate"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">Ollama Model</Label>
                <Input 
                  value={settings.ollama_model}
                  onChange={(e) => setSettings({...settings, ollama_model: e.target.value})}
                  className="font-mono text-xs brutalist-border"
                  placeholder="llama3"
                />
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} className="brutalist-border font-mono text-xs">
            Batal
          </Button>
          <Button onClick={handleSave} disabled={loading || saving} className="brutalist-border font-mono text-xs bg-[#435A76] hover:bg-[#2b3a4c]">
            {saving ? "Menyimpan..." : <><Save className="size-3 mr-2" /> Simpan</>}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
