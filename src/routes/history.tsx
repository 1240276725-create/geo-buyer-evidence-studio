import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FolderOpen, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { PageHeading } from "@/components/workspace/headings";
import { calcQuote, diagnose, formatRate, formatYuan } from "@/lib/geo-calc";
import { useWorkspace } from "@/lib/workspace-store";

export const Route = createFileRoute("/history")({
  head: () => ({ meta: [
    { title: "历史研究项目 · AI Brand Intelligence Studio" },
    { name: "description", content: "保存和载入本次访问中的品牌研究、证据与报价演示快照。" },
    { property: "og:title", content: "历史研究项目 · AI Brand Intelligence Studio" },
    { property: "og:description", content: "查看并载入诊断、调研与报价的演示项目快照。" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HistoryPage,
});

function HistoryPage() {
  const { history, saveSnapshot, loadSnapshot, deleteSnapshot, project } = useWorkspace();
  const navigate = useNavigate();
  return (
    <>
      <PageHeading
        label="HISTORY"
        title="历史研究项目"
        description="保存当前项目的诊断、证据和报价快照，随时载入继续工作。快照仅保留在本次访问中，刷新后恢复演示归档。"
        action={
          <Button
            onClick={() => {
              saveSnapshot();
              toast.success("已保存当前项目快照", { description: project });
            }}
          >
            <Save /> 保存当前项目
          </Button>
        }
      />
      <div className="history-list">
        {history.length === 0 && <p className="panel">暂无历史项目</p>}
        {history.map((h) => {
          const d = diagnose(h.monitoring).overall;
          const q = calcQuote(h.config);
          return (
            <article className="panel history-card" key={h.id}>
              <div>
                <strong>{h.name}</strong>
                <span>{h.profile.company} · {h.savedAt}</span>
                <span>
                  提及率 {formatRate(d.brandRate)} · {h.evidence.length} 条调研记录 · 已确认小计 {formatYuan(q.subtotal)}
                </span>
              </div>
              <div className="page-actions">
                <Button
                  variant="outline"
                  onClick={() => {
                    loadSnapshot(h.id);
                    toast.success("已载入项目", { description: h.name });
                    navigate({ to: "/dashboard" });
                  }}
                >
                  <FolderOpen /> 载入
                </Button>
                <Button variant="ghost" size="icon" aria-label={`删除 ${h.name}`} onClick={() => deleteSnapshot(h.id)}>
                  <Trash2 />
                </Button>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
