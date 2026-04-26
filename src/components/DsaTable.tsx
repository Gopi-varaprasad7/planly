import { useMemo, useState } from "react";
import { ChevronDown, ExternalLink, Search, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DifficultyBadge } from "@/components/DifficultyBadge";
import { ConfidenceStars } from "@/components/ConfidenceSelector";
import { TopicChips } from "@/components/TopicPicker";
import { problemsRepo } from "@/lib/storage";
import { useTrackerStore } from "@/hooks/use-tracker-store";
import { cn } from "@/lib/utils";

type SortKey = "date" | "name" | "difficulty" | "confidence";

const difficultyOrder = { Easy: 1, Medium: 2, Hard: 3 } as const;

export function DsaTable() {
  const problems = useTrackerStore(() => problemsRepo.list());

  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState<string>("all");
  const [difficulty, setDifficulty] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [expanded, setExpanded] = useState<string | null>(null);

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    problems.forEach((p) => p.topics.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [problems]);

  const filtered = useMemo(() => {
    let list = problems;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.name.toLowerCase().includes(q));
    }
    if (topic !== "all") list = list.filter((p) => p.topics.includes(topic));
    if (difficulty !== "all") list = list.filter((p) => p.difficulty === difficulty);
    list = [...list].sort((a, b) => {
      switch (sortKey) {
        case "name":
          return a.name.localeCompare(b.name);
        case "difficulty":
          return difficultyOrder[a.difficulty] - difficultyOrder[b.difficulty];
        case "confidence":
          return b.confidence - a.confidence;
        case "date":
        default:
          return new Date(b.solvedAt).getTime() - new Date(a.solvedAt).getTime();
      }
    });
    return list;
  }, [problems, search, topic, difficulty, sortKey]);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle>Problem log</CardTitle>
        <div className="mt-3 flex flex-wrap gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search problems…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={topic} onValueChange={setTopic}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All topics</SelectItem>
              {allTopics.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={difficulty} onValueChange={setDifficulty}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="Easy">Easy</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Hard">Hard</SelectItem>
            </SelectContent>
          </Select>
          <Select value={sortKey} onValueChange={(v) => setSortKey(v as SortKey)}>
            <SelectTrigger className="w-[160px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">Newest first</SelectItem>
              <SelectItem value="name">Name (A–Z)</SelectItem>
              <SelectItem value="difficulty">Difficulty</SelectItem>
              <SelectItem value="confidence">Confidence</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-0 sm:px-6">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            No problems match your filters.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"></TableHead>
                <TableHead>Problem</TableHead>
                <TableHead className="hidden md:table-cell">Topics</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead className="hidden sm:table-cell">Confidence</TableHead>
                <TableHead className="hidden lg:table-cell">Date</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => {
                const open = expanded === p.id;
                return (
                  <>
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      onClick={() => setExpanded(open ? null : p.id)}
                    >
                      <TableCell>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 text-muted-foreground transition-transform",
                            open && "rotate-180",
                          )}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{p.name}</span>
                          {p.url && (
                            <a
                              href={p.url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="text-muted-foreground hover:text-primary"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <TopicChips topics={p.topics} />
                      </TableCell>
                      <TableCell>
                        <DifficultyBadge value={p.difficulty} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <ConfidenceStars value={p.confidence} />
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                        {new Date(p.solvedAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            problemsRepo.remove(p.id);
                          }}
                          aria-label="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                    {open && (
                      <TableRow key={p.id + "-notes"} className="bg-muted/30 hover:bg-muted/30">
                        <TableCell></TableCell>
                        <TableCell colSpan={6} className="py-4">
                          <div className="space-y-2">
                            <div className="md:hidden">
                              <TopicChips topics={p.topics} />
                            </div>
                            {p.notes ? (
                              <p className="whitespace-pre-wrap text-sm text-foreground/90">
                                {p.notes}
                              </p>
                            ) : (
                              <p className="text-sm italic text-muted-foreground">No notes.</p>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
