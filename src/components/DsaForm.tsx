import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfidenceSelector } from "@/components/ConfidenceSelector";
import { TopicPicker } from "@/components/TopicPicker";
import { problemsRepo } from "@/lib/storage";
import type { Difficulty } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

export function DsaForm() {
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [confidence, setConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [notes, setNotes] = useState("");
  const [url, setUrl] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const reset = () => {
    setName("");
    setTopics([]);
    setDifficulty("Medium");
    setConfidence(3);
    setNotes("");
    setUrl("");
    setDate(new Date().toISOString().slice(0, 10));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "Problem name is required", variant: "destructive" });
      return;
    }
    problemsRepo.add({
      name: name.trim(),
      topics,
      difficulty,
      confidence,
      notes: notes.trim() || undefined,
      url: url.trim() || undefined,
      solvedAt: new Date(date + "T12:00:00").toISOString(),
    });
    toast({ title: "Problem logged", description: name });
    reset();
  };

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>Log a problem</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="name">Problem name</Label>
            <Input
              id="name"
              placeholder="e.g., Two Sum"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <Label>Topic tags</Label>
            <TopicPicker value={topics} onChange={setTopics} />
          </div>

          <div className="space-y-2">
            <Label>Difficulty</Label>
            <Select value={difficulty} onValueChange={(v) => setDifficulty(v as Difficulty)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Easy">Easy</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Confidence (1–5)</Label>
            <div className="flex h-10 items-center">
              <ConfidenceSelector value={confidence} onChange={setConfidence} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Problem URL</Label>
            <Input
              id="url"
              type="url"
              placeholder="https://leetcode.com/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date solved</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Approach, edge cases, time/space complexity…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
            />
          </div>

          <div className="md:col-span-2 flex justify-end">
            <Button type="submit" className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add problem
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
