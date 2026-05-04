import React, { useState, useRef } from "react";
import {
  ChevronRight,
  ChevronLeft,
  RefreshCcw,
  Settings,
  Download,
  Edit3,
  X,
  Check,
  Layout,
  Eye,
  Trash2,
  Save,
  Plus,
  Info,
  Target,
  RotateCcw,
  GitBranch,
  Link as LinkIcon,
  Calendar,
  ArrowRight,
} from "lucide-react";

// --- 型別定義 (TypeScript Interfaces) ---
interface LinkSetting {
  keyword: string;
  url: string;
}

interface StepData {
  module: string;
  action: string;
  desc: string;
  q3Specific?: boolean;
}

interface BranchOption extends StepData {
  id: string | number;
}

interface Question {
  id: string;
  text: string;
  yesLabel: string;
  noLabel: string;
  yesType: string | null;
  yesData?: StepData | null;
  noType: string | null;
  noData?: BranchOption[] | null;
}

interface Config {
  fontFamily: string;
  linkSettings: LinkSetting[];
  baseSteps: StepData[];
  questions: Question[];
}

interface FlowItem extends StepData {
  isBranchSelection?: boolean;
  isSelectedBranch?: boolean;
  qId?: string;
  options?: BranchOption[];
  originalOptions?: BranchOption[];
}

const App: React.FC = () => {
  // --- 版本設定 ---
  const VERSION = "v5.5.0 © 2026 (High Resolution Export)";

  // --- 初始模板設定 ---
  const initialConfig: Config = {
    fontFamily:
      '"PingFang TC", "Hiragino Sans GB", "Microsoft JhengHei", "Noto Sans TC", sans-serif',
    linkSettings: [
      { keyword: "新商品", url: "https://help.example.com/new-product" },
      { keyword: "報價單", url: "https://help.example.com/quotation" },
    ],
    baseSteps: [
      {
        module: "廠務模組 > 基本資料",
        action: "〔品項資料管理〕",
        desc: "建立新商品的基本資料（如：品名、規格、單位等）。",
      },
      {
        module: "廠務模組 > 農易訂管理",
        action: "〔產品內容管理〕",
        desc: "維護新商品在 APP 上的顯示資訊（如：圖片、詳細介紹）。",
      },
    ],
    questions: [
      {
        id: "q1",
        text: "客戶是否需要針對不同對象設定不同價格？",
        yesLabel: "是 (需個別定價)",
        noLabel: "否 (公定價即可)",
        yesType: "step",
        yesData: {
          module: "廠務模組 > 銷貨管理",
          action: "〔報價單〕",
          desc: "針對特定客戶建立專屬報價單來維護價格。",
        },
        noType: "branch",
        noData: [
          {
            id: "batch",
            module: "廠務模組 > 農易訂管理",
            action: "〔產品批次更新〕",
            desc: "統一設定所有 APP 客戶看到的商品狀態與金額。",
          },
          {
            id: "quote",
            module: "廠務模組 > 銷貨管理",
            action: "〔報價單〕",
            desc: "建立一張「不限客戶」的報價單，作為全站公定價。",
          },
        ],
      },
      {
        id: "q2",
        text: "是否有連鎖店 or 多位客戶共用同一組價格的情況？",
        yesLabel: "是 (需群組管理)",
        noLabel: "否 (單獨設定即可)",
        yesType: "step",
        yesData: {
          module: "廠務模組 > 銷貨管理",
          action: "〔報價單群組〕",
          desc: "先建立群組，將多位客戶歸類後，再統一設定報價單。",
        },
        noType: null,
      },
      {
        id: "q3",
        text: "新增商品時，是否只需對部分客戶上架？",
        yesLabel: "是 (分客上架)",
        noLabel: "否 (全客上架)",
        yesType: "step",
        yesData: {
          q3Specific: true,
          module: "廠務模組 > 銷貨管理",
          action: "〔報價單〕",
          desc: "在報價單內加入新商品，該客戶的 APP 才會顯示該品項。",
        },
        noType: null,
      },
      {
        id: "q4",
        text: "是否需要管理商品的「可訂購量」或購買上限？",
        yesLabel: "是 (需控管)",
        noLabel: "否 (不控管)",
        yesType: "step",
        yesData: {
          module: "廠務模組 > 農易訂管理",
          action: "〔產品批次更新〕",
          desc: "於此處設定商品的訂購量限制及可銷售數量控管。",
        },
        noType: null,
      },
    ],
  };

  const [step, setStep] = useState<number>(0);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [config, setConfig] = useState<Config>(initialConfig);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [history, setHistory] = useState<number[]>([]);
  const [editableFlow, setEditableFlow] = useState<FlowItem[]>([]);
  const [customTips, setCustomTips] = useState<Record<string, string>>({
    quoteTitle: "報價單應用小撇步",
    quoteDesc:
      "當您需要新增報價單時，請妥善利用報價單的「複製」功能，能大幅節省重複輸入的時間。",
    syncTitle: "APP 資料同步提示",
    syncDesc:
      "完成後台設定後，建議提醒用戶重新整理 APP 緩存，確保最新價格與商品資訊能準確呈現。",
    stockTitle: "可訂購量控管建議",
    stockDesc:
      "請記得在「產品批次更新」定期檢視可訂購數量，避免商品售完卻未關閉。",
  });

  const resultRef = useRef<HTMLDivElement>(null);

  const formatTextWithLinks = (
    text: string | undefined,
    forceEnable: boolean = false
  ) => {
    if (!text) return "";
    if (config.linkSettings.length === 0 || !forceEnable) return text;
    const sortedKeywords = [...config.linkSettings].sort(
      (a, b) => b.keyword.length - a.keyword.length
    );
    const keywords = sortedKeywords.map((item) =>
      item.keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    );
    const regex = new RegExp(`(${keywords.join("|")})`, "g");
    const parts = text.split(regex);
    return parts.map((part, i) => {
      const linkObj = config.linkSettings.find((s) => s.keyword === part);
      if (linkObj && linkObj.url) {
        return (
          <span
            key={`${part}-${i}`}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.open(linkObj.url, "_blank", "noopener,noreferrer");
            }}
            className="export-link text-[#45B6B0] font-black underline underline-offset-4 cursor-pointer hover:text-[#2C2D4B] transition-all inline-block mx-0.5"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const downloadImage = async () => {
    if (!resultRef.current) return;
    try {
      await document.fonts.ready;
      if (!(window as any).htmlToImage) {
        const script = document.createElement("script");
        script.src =
          "https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.11/html-to-image.min.js";
        document.head.appendChild(script);
        await new Promise((r) => (script.onload = r));
      }
      const undoButtons =
        document.querySelectorAll<HTMLElement>(".export-hide-undo");
      undoButtons.forEach((btn) => (btn.style.visibility = "hidden"));
      const dataUrl = await (window as any).htmlToImage.toPng(
        resultRef.current,
        {
          pixelRatio: 3,
          backgroundColor: "#FFFFFF",
          fontEmbedCSS: "",
          filter: (node: HTMLElement) => {
            if (
              node.tagName === "LINK" &&
              (node as HTMLLinkElement).rel === "stylesheet" &&
              (node as HTMLLinkElement).href &&
              !(node as HTMLLinkElement).href.startsWith(window.location.origin)
            ) {
              return false;
            }
            return true;
          },
        }
      );
      undoButtons.forEach((btn) => (btn.style.visibility = ""));
      const link = document.createElement("a");
      link.download = `產品上架流程建議-${new Date().getTime()}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("匯出錯誤處理:", err);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
    setHistory([]);
    setEditableFlow([]);
  };

  const handleGoBack = () => {
    if (history.length === 0) {
      setStep(0);
      return;
    }
    const prevStep = history[history.length - 1];
    const newHistory = [...history];
    newHistory.pop();
    setStep(prevStep);
    setHistory(newHistory);
  };

  const handleAnswer = (qId: string, val: string) => {
    const newAnswers = { ...answers, [qId]: val };
    setAnswers(newAnswers);
    const currentStep = step;
    setHistory([...history, currentStep]);
    const nextStep = step + 1;
    setStep(nextStep);
    if (nextStep > config.questions.length) generateFlow(newAnswers);
  };

  const generateFlow = (fullAnswers: Record<string, string>) => {
    const baseFlow: FlowItem[] = [...config.baseSteps];
    const dynamicSteps: FlowItem[] = [];
    config.questions.forEach((q) => {
      const userAns = fullAnswers[q.id];
      const typeKey = userAns === "是" ? "yesType" : "noType";
      const dataKey = userAns === "是" ? "yesData" : "noData";

      if (
        q[typeKey as keyof Question] === "step" &&
        q[dataKey as keyof Question]
      ) {
        dynamicSteps.push({ ...(q[dataKey as keyof Question] as StepData) });
      } else if (
        q[typeKey as keyof Question] === "branch" &&
        q[dataKey as keyof Question]
      ) {
        dynamicSteps.push({
          module: "",
          action: "",
          desc: "",
          isBranchSelection: true,
          options: q[dataKey as keyof Question] as BranchOption[],
          qId: q.id,
          originalOptions: q[dataKey as keyof Question] as BranchOption[],
        });
      }
    });

    dynamicSteps.sort((a, b) => {
      const getAction = (item: FlowItem) =>
        item.isBranchSelection ? "" : item.action || "";
      const aAct = getAction(a);
      const bAct = getAction(b);
      if (aAct.includes("群組") && bAct.includes("〔報價單〕")) return -1;
      if (bAct.includes("群組") && aAct.includes("〔報價單〕")) return 1;
      return 0;
    });
    setEditableFlow([...baseFlow, ...dynamicSteps]);
  };

  const handleBranchSelect = (
    qId: string | undefined,
    branchId: string | number
  ) => {
    const newFlow = editableFlow.map((item) => {
      if (item.isBranchSelection && item.qId === qId && item.options) {
        const branch = item.options.find((b) => b.id === branchId);
        if (branch) {
          return {
            ...branch,
            isBranchSelection: false,
            isSelectedBranch: true,
            qId: qId,
            originalOptions: item.originalOptions,
          };
        }
      }
      return item;
    });
    setEditableFlow(newFlow);
  };

  const handleBranchUndo = (qId: string | undefined) => {
    const newFlow = editableFlow.map((item) => {
      if (item.isSelectedBranch && item.qId === qId) {
        return {
          module: "",
          action: "",
          desc: "",
          isBranchSelection: true,
          options: item.originalOptions,
          qId: qId,
          originalOptions: item.originalOptions,
        };
      }
      return item;
    });
    setEditableFlow(newFlow);
  };

  const handleTipEdit = (field: string, value: string) => {
    setCustomTips((prev) => ({ ...prev, [field]: value }));
  };

  const getSummaryTags = () => {
    const tags = [];
    if (answers["q1"] === "是") tags.push("差異化定價");
    else tags.push("公定價模式");
    if (answers["q2"] === "是") tags.push("群組管理");
    if (answers["q3"] === "是") tags.push("分客上架");
    if (answers["q4"] === "是") tags.push("控管訂購量");
    return tags;
  };

  const getCurrentDate = () => {
    const d = new Date();
    return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}.${String(d.getDate()).padStart(2, "0")}`;
  };

  return (
    <div
      className="min-h-screen bg-[#F4F5F7] text-[#1F2035] pb-20 transition-all duration-300"
      style={{ fontFamily: config.fontFamily }}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        rel="preconnect"
        href="https://fonts.gstatic.com"
        crossOrigin="anonymous"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700;900&display=swap"
        rel="stylesheet"
      />
      <style>{`
        body { font-family: ${config.fontFamily}; -webkit-font-smoothing: antialiased; line-height: 1.6; }
        .editable-field:hover { background-color: #F1F5F9; border-radius: 6px; outline: 1px dashed #CBD5E1; padding: 2px 4px; margin: -2px -4px; }
        .editable-field:focus { background-color: white; outline: 2px solid #2C2D4B; border-radius: 6px; }
        @media print { .no-print { display: none !important; } }
      `}</style>
      {/* 管理員控制 */}
      <div className="fixed top-6 left-6 z-[60] no-print">
        <button
          onClick={() => setIsAdmin(!isAdmin)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg transition-all border ${
            isAdmin
              ? "bg-[#2C2D4B] text-white"
              : "bg-white text-slate-600 border-slate-200 hover:border-[#45B6B0]"
          }`}
        >
          {isAdmin ? <Eye size={16} /> : <Settings size={16} />}
          <span className="text-sm font-bold tracking-tight">
            {isAdmin ? "檢視診斷報告" : "修改流程設定"}
          </span>
        </button>
      </div>
      <div className="max-w-5xl mx-auto pt-20 px-6">
        {isAdmin ? (
          /* ================= 管理模式 ================= */
          <div className="space-y-8 pb-20 animate-in fade-in duration-500">
            <div className="px-4">
              <h2 className="font-black text-[#2C2D4B] text-3xl mb-2 flex items-center gap-3">
                <Edit3 size={28} className="text-[#45B6B0]" /> 流程邏輯設定台
              </h2>
              <p className="text-slate-400 text-sm font-medium">
                調整問題路徑與預設步驟，系統將自動演算最佳 SOP
              </p>
            </div>
            {/* 1. 超連結設定 */}
            <section className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/40">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <LinkIcon size={14} /> 關鍵字超連結對照表
                </h3>
                <button
                  onClick={() =>
                    setConfig({
                      ...config,
                      linkSettings: [
                        ...config.linkSettings,
                        { keyword: "新關鍵字", url: "" },
                      ],
                    })
                  }
                  className="text-xs font-bold text-[#45B6B0] bg-[#45B6B0]/10 px-4 py-2 rounded-xl hover:bg-[#45B6B0]/20 transition-all flex items-center gap-1.5"
                >
                  <Plus size={14} /> 新增關鍵字
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {config.linkSettings.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 group transition-all hover:bg-white hover:shadow-md"
                  >
                    <div className="flex-1 space-y-2">
                      <input
                        className="w-full p-2 border border-slate-200 rounded-lg text-xs font-bold focus:border-[#45B6B0] outline-none"
                        value={item.keyword}
                        onChange={(e) => {
                          const n = [...config.linkSettings];
                          n[idx].keyword = e.target.value;
                          setConfig({ ...config, linkSettings: n });
                        }}
                        placeholder="關鍵字"
                      />
                      <input
                        className="w-full p-2 border border-slate-200 rounded-lg text-[10px] focus:border-[#45B6B0] outline-none"
                        value={item.url}
                        onChange={(e) => {
                          const n = [...config.linkSettings];
                          n[idx].url = e.target.value;
                          setConfig({ ...config, linkSettings: n });
                        }}
                        placeholder="https://..."
                      />
                    </div>
                    <button
                      onClick={() =>
                        setConfig({
                          ...config,
                          linkSettings: config.linkSettings.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="p-2 text-slate-300 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
            {/* 2. 固定步驟 */}
            <section className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/40">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                  <Layout size={14} /> Base Steps / 固定核心步驟
                </h3>
                <button
                  onClick={() =>
                    setConfig({
                      ...config,
                      baseSteps: [
                        ...config.baseSteps,
                        { module: "新模組", action: "功能名稱", desc: "描述" },
                      ],
                    })
                  }
                  className="text-xs font-bold text-[#45B6B0] bg-[#45B6B0]/10 px-4 py-2 rounded-xl hover:bg-[#45B6B0]/20 transition-all flex items-center gap-1.5"
                >
                  <Plus size={14} /> 增加步驟
                </button>
              </div>
              <div className="space-y-4">
                {config.baseSteps.map((s, idx) => (
                  <div
                    key={idx}
                    className="p-5 bg-slate-50 rounded-3xl grid md:grid-cols-2 gap-4 border border-slate-100 relative group transition-all hover:bg-white hover:shadow-md"
                  >
                    <button
                      onClick={() =>
                        setConfig({
                          ...config,
                          baseSteps: config.baseSteps.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="absolute -top-2 -right-2 bg-white border border-rose-100 text-rose-400 rounded-full p-1.5 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 size={14} />
                    </button>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                        模組路徑
                      </label>
                      <input
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-sm font-bold"
                        value={s.module}
                        onChange={(e) => {
                          const n = [...config.baseSteps];
                          n[idx].module = e.target.value;
                          setConfig({ ...config, baseSteps: n });
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-[#45B6B0] uppercase ml-1">
                        功能名稱
                      </label>
                      <input
                        className="w-full p-2.5 border border-[#45B6B0]/20 rounded-xl text-sm font-bold text-[#45B6B0]"
                        value={s.action}
                        onChange={(e) => {
                          const n = [...config.baseSteps];
                          n[idx].action = e.target.value;
                          setConfig({ ...config, baseSteps: n });
                        }}
                      />
                    </div>
                    <div className="md:col-span-2 space-y-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase ml-1">
                        步驟描述
                      </label>
                      <textarea
                        className="w-full p-2.5 border border-slate-200 rounded-xl text-xs min-h-[60px]"
                        value={s.desc}
                        onChange={(e) => {
                          const n = [...config.baseSteps];
                          n[idx].desc = e.target.value;
                          setConfig({ ...config, baseSteps: n });
                        }}
                        rows={2}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
            {/* 3. 問題邏輯設定台 */}
            {config.questions.map((q, qIdx) => (
              <section
                key={q.id}
                className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/40"
              >
                <div className="flex items-center gap-4 mb-8">
                  <span className="w-10 h-10 bg-[#2C2D4B] text-white rounded-2xl flex items-center justify-center font-black text-sm shadow-lg shadow-[#2C2D4B]/20">
                    0{qIdx + 1}
                  </span>
                  <div className="flex-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase ml-1 block mb-1">
                      診斷問題標題
                    </label>
                    <input
                      className="w-full text-xl font-black border-b-2 border-slate-100 focus:border-[#45B6B0] outline-none pb-2 transition-colors"
                      value={q.text}
                      onChange={(e) => {
                        const n = [...config.questions];
                        n[qIdx].text = e.target.value;
                        setConfig({ ...config, questions: n });
                      }}
                    />
                  </div>
                </div>
                <div className="grid md:grid-cols-2 gap-10">
                  {(["yes", "no"] as const).map((mode) => {
                    const typeKey = `${mode}Type` as keyof Question;
                    const dataKey = `${mode}Data` as keyof Question;
                    const labelKey = `${mode}Label` as keyof Question;
                    const color = mode === "yes" ? "#45B6B0" : "#c0582d";

                    return (
                      <div key={mode} className="space-y-5">
                        <div className="flex justify-between items-end px-1">
                          <div className="space-y-1">
                            <label className="text-[10px] font-black text-slate-400 uppercase block">
                              按鈕顯示文字
                            </label>
                            <input
                              className="text-sm font-black uppercase tracking-widest bg-transparent border-b border-slate-200 focus:border-slate-400 outline-none w-40"
                              style={{ color }}
                              value={String(q[labelKey] || "")}
                              onChange={(e) => {
                                const n = [...config.questions];
                                (n[qIdx] as any)[labelKey] = e.target.value;
                                setConfig({ ...config, questions: n });
                              }}
                            />
                          </div>
                          <div className="space-y-1 text-right">
                            <label className="text-[10px] font-black text-slate-400 uppercase block">
                              觸發類型
                            </label>
                            <select
                              className="text-[11px] font-bold border-2 border-slate-100 rounded-lg p-1.5 outline-none focus:border-[#45B6B0]"
                              value={String(q[typeKey] || "")}
                              onChange={(e) => {
                                const n = [...config.questions];
                                const val = e.target.value;
                                (n[qIdx] as any)[typeKey] = val || null;
                                (n[qIdx] as any)[dataKey] =
                                  val === "branch"
                                    ? [
                                        {
                                          id: Date.now(),
                                          module: "",
                                          action: "",
                                          desc: "",
                                        },
                                      ]
                                    : val === "step"
                                    ? { module: "", action: "", desc: "" }
                                    : null;
                                setConfig({ ...config, questions: n });
                              }}
                            >
                              <option value="">無動作</option>
                              <option value="step">增加單一步驟</option>
                              <option value="branch">提供多選分支</option>
                            </select>
                          </div>
                        </div>
                        {q[typeKey] === "step" && q[dataKey] && (
                          <div className="bg-slate-50 p-5 rounded-3xl space-y-3 border border-slate-100">
                            <input
                              className="w-full p-2 border border-slate-200 rounded-xl text-xs font-bold"
                              value={(q[dataKey] as StepData).module || ""}
                              onChange={(e) => {
                                const n = [...config.questions];
                                ((n[qIdx] as any)[dataKey] as StepData).module =
                                  e.target.value;
                                setConfig({ ...config, questions: n });
                              }}
                              placeholder="模組路徑"
                            />
                            <input
                              className="w-full p-2 border border-slate-200 rounded-xl text-xs font-black text-[#2C2D4B]"
                              value={(q[dataKey] as StepData).action || ""}
                              onChange={(e) => {
                                const n = [...config.questions];
                                ((n[qIdx] as any)[dataKey] as StepData).action =
                                  e.target.value;
                                setConfig({ ...config, questions: n });
                              }}
                              placeholder="功能名稱"
                            />
                            <textarea
                              className="w-full p-2 border border-slate-200 rounded-xl text-xs"
                              value={(q[dataKey] as StepData).desc || ""}
                              onChange={(e) => {
                                const n = [...config.questions];
                                ((n[qIdx] as any)[dataKey] as StepData).desc =
                                  e.target.value;
                                setConfig({ ...config, questions: n });
                              }}
                              placeholder="步驟描述文字"
                              rows={2}
                            />
                          </div>
                        )}
                        {q[typeKey] === "branch" && q[dataKey] && (
                          <div className="space-y-3">
                            {(q[dataKey] as BranchOption[]).map(
                              (branch, bi) => (
                                <div
                                  key={bi}
                                  className="bg-slate-50 p-4 rounded-3xl relative space-y-2 border border-slate-100 group/item"
                                >
                                  <button
                                    onClick={() => {
                                      const n = [...config.questions];
                                      (n[qIdx] as any)[dataKey] = (
                                        q[dataKey] as BranchOption[]
                                      ).filter((_, i) => i !== bi);
                                      setConfig({ ...config, questions: n });
                                    }}
                                    className="absolute -top-1 -right-1 text-slate-300 hover:text-rose-400 bg-white rounded-full p-1 shadow-sm opacity-0 group-item-hover:opacity-100 transition-opacity"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                  <input
                                    className="w-full p-1.5 border border-slate-100 rounded-lg text-[10px] font-bold"
                                    value={branch.module}
                                    onChange={(e) => {
                                      const n = [...config.questions];
                                      (
                                        (n[qIdx] as any)[
                                          dataKey
                                        ] as BranchOption[]
                                      )[bi].module = e.target.value;
                                      setConfig({ ...config, questions: n });
                                    }}
                                    placeholder="分支模組"
                                  />
                                  <input
                                    className="w-full p-1.5 border border-slate-100 rounded-lg text-[11px] font-black text-[#2C2D4B]"
                                    value={branch.action}
                                    onChange={(e) => {
                                      const n = [...config.questions];
                                      (
                                        (n[qIdx] as any)[
                                          dataKey
                                        ] as BranchOption[]
                                      )[bi].action = e.target.value;
                                      setConfig({ ...config, questions: n });
                                    }}
                                    placeholder="分支選項標題"
                                  />
                                  <textarea
                                    className="w-full p-1.5 border border-slate-100 rounded-lg text-[10px]"
                                    value={branch.desc}
                                    onChange={(e) => {
                                      const n = [...config.questions];
                                      (
                                        (n[qIdx] as any)[
                                          dataKey
                                        ] as BranchOption[]
                                      )[bi].desc = e.target.value;
                                      setConfig({ ...config, questions: n });
                                    }}
                                    placeholder="分支功能描述"
                                    rows={1}
                                  />
                                </div>
                              )
                            )}
                            <button
                              onClick={() => {
                                const n = [...config.questions];
                                (
                                  (n[qIdx] as any)[dataKey] as BranchOption[]
                                ).push({
                                  id: Date.now(),
                                  module: "",
                                  action: "",
                                  desc: "",
                                });
                                setConfig({ ...config, questions: n });
                              }}
                              className="w-full py-2.5 border-2 border-dashed border-slate-200 rounded-2xl text-[10px] font-black text-slate-400 hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center justify-center gap-1.5"
                            >
                              <Plus size={12} /> 新增分支項目
                            </button>
                          </div>
                        )}
                        {!q[typeKey] && (
                          <div className="h-20 flex items-center justify-center border-2 border-dashed border-slate-100 rounded-3xl text-[10px] font-bold text-slate-300 italic">
                            選取此答案後無後續步驟
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
            <div className="flex justify-center pt-10">
              <button
                onClick={() => {
                  setIsAdmin(false);
                  window.scrollTo(0, 0);
                }}
                className="px-16 py-5 bg-[#2C2D4B] text-white rounded-[2rem] font-black shadow-2xl shadow-[#2C2D4B]/30 flex items-center gap-3 hover:bg-[#3E3F6B] hover:scale-[1.02] transition-all active:scale-95"
              >
                <Save size={22} /> 保存更動並返回預覽報告
              </button>
            </div>
          </div>
        ) : (
          /* ================= 使用者介面 ================= */
          <>
            {step === 0 && (
              <div className="text-center animate-in fade-in zoom-in-95 duration-700 max-w-2xl mx-auto">
                <div className="bg-white rounded-[3.5rem] p-16 border border-slate-100 shadow-2xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-gradient-to-br from-[#45B6B0]/10 to-transparent rounded-full -mr-[200px] -mt-[200px]"></div>
                  <div className="w-20 h-20 bg-[#2C2D4B] text-white rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-xl relative z-10">
                    <Target size={36} />
                  </div>
                  <h1 className="font-black text-4xl mb-4 text-[#2C2D4B] tracking-tight relative z-10">
                    產品上架流程診斷
                  </h1>
                  <p className="text-slate-500 mb-12 max-w-sm mx-auto font-medium text-base leading-relaxed relative z-10 opacity-80">
                    分析您的業務需求，自動產生
                    <br />
                    最簡潔且精準的後台標準操作流程。
                  </p>
                  <button
                    onClick={() => setStep(1)}
                    className="px-12 py-5 bg-[#2C2D4B] text-white rounded-[2rem] font-black hover:bg-[#3E3F6B] shadow-xl shadow-[#2C2D4B]/20 text-xl flex items-center gap-3 mx-auto relative z-10 group transition-all hover:scale-105 active:scale-95"
                  >
                    啟動診斷{" "}
                    <ChevronRight
                      size={22}
                      className="group-hover:translate-x-1 transition-transform"
                    />
                  </button>
                </div>
              </div>
            )}
            {config.questions.map(
              (q, idx) =>
                step === idx + 1 && (
                  <div
                    key={q.id}
                    className="animate-in slide-in-from-bottom-8 duration-600 max-w-3xl mx-auto px-4"
                  >
                    <div className="mb-10 flex items-center gap-4">
                      <span className="px-5 py-2 bg-[#2C2D4B] text-white text-[11px] font-black rounded-full uppercase tracking-[0.2em] shadow-lg shadow-[#2C2D4B]/10">
                        Question 0{idx + 1}
                      </span>
                      <div className="h-0.5 flex-1 bg-slate-200/60 rounded-full"></div>
                    </div>
                    <h2 className="text-3xl font-black text-[#2C2D4B] mb-12 leading-snug tracking-tight px-2">
                      {q.text}
                    </h2>
                    <div className="grid md:grid-cols-2 gap-8">
                      <button
                        onClick={() => handleAnswer(q.id, "是")}
                        className="p-10 text-left bg-white border-2 border-slate-100 rounded-[2.5rem] hover:border-[#45B6B0] hover:shadow-2xl hover:shadow-[#45B6B0]/10 transition-all active:scale-[0.98] group relative overflow-hidden"
                      >
                        <div className="w-14 h-14 bg-[#45B6B0]/10 text-[#45B6B0] rounded-[1.25rem] mb-8 flex items-center justify-center group-hover:bg-[#45B6B0] group-hover:text-white transition-all duration-300">
                          <Check size={32} strokeWidth={3} />
                        </div>
                        <div className="text-2xl font-black tracking-tight text-[#1F2035]">
                          {q.yesLabel}
                        </div>
                      </button>
                      <button
                        onClick={() => handleAnswer(q.id, "否")}
                        className="p-10 text-left bg-white border-2 border-slate-100 rounded-[2.5rem] hover:border-[#c0582d] hover:shadow-2xl hover:shadow-[#c0582d]/10 transition-all active:scale-[0.98] group relative overflow-hidden"
                      >
                        <div className="w-14 h-14 bg-[#fde6d2] text-[#c0582d] rounded-[1.25rem] mb-8 flex items-center justify-center group-hover:bg-[#c0582d] group-hover:text-white transition-all duration-300">
                          <X size={32} strokeWidth={3} />
                        </div>
                        <div className="text-2xl font-black tracking-tight text-[#1F2035]">
                          {q.noLabel}
                        </div>
                      </button>
                    </div>
                    <div className="mt-20 flex justify-center no-print">
                      <button
                        onClick={handleGoBack}
                        className="text-slate-400 hover:text-[#2C2D4B] flex items-center gap-2 text-sm font-black transition-all py-4 px-8 rounded-2xl hover:bg-white shadow-sm border border-transparent hover:border-slate-100"
                      >
                        <ChevronLeft size={18} /> 返回上一題
                      </button>
                    </div>
                  </div>
                )
            )}
            {step > config.questions.length && (
              <div className="space-y-10 animate-in zoom-in-98 duration-700 pb-20 px-2">
                <div
                  ref={resultRef}
                  className="bg-white rounded-[3rem] shadow-2xl relative overflow-hidden border border-slate-100"
                >
                  {/* Header */}
                  <div className="bg-white px-12 py-12 border-b border-slate-50 relative">
                    <div className="absolute right-12 top-12 flex items-center gap-2 text-slate-400 px-5 py-2.5 border border-slate-100 rounded-2xl bg-slate-50/30">
                      <Calendar size={18} />
                      <span className="font-bold text-sm tracking-widest">
                        {getCurrentDate()}
                      </span>
                    </div>
                    <p className="text-[11px] font-black text-[#45B6B0] mb-5 uppercase tracking-[0.25em] opacity-80">
                      Analysis Result / Listing Workflow
                    </p>
                    <h2 className="text-4xl font-black text-[#2C2D4B] tracking-tight mb-8">
                      產品上架作業流程建議
                    </h2>
                    <div className="flex flex-wrap gap-4">
                      {getSummaryTags().map((tag, i) => (
                        <div
                          key={i}
                          className="bg-[#fde6d2] px-5 py-2 rounded-xl flex items-center justify-center border border-[#fbd5b8] shadow-sm"
                        >
                          <span className="text-[#c0582d] font-black text-sm tracking-widest">
                            #{tag}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="p-12 grid md:grid-cols-12 gap-16 items-start">
                    <div className="md:col-span-7 space-y-12">
                      {editableFlow.map((item, idx) => (
                        <div
                          key={idx}
                          className="relative flex gap-8 items-stretch group"
                        >
                          {idx < editableFlow.length - 1 && (
                            <div className="absolute top-14 left-[1.375rem] w-0.5 h-[calc(100%+2.5rem)] bg-slate-100" />
                          )}
                          <div className="flex-shrink-0 pt-2 z-10">
                            <div
                              className={`w-12 h-12 rounded-[1rem] flex items-center justify-center shadow-lg transition-transform duration-300 ${
                                item.isBranchSelection
                                  ? "bg-[#45B6B0] shadow-[#45B6B0]/20"
                                  : "bg-[#2C2D4B] shadow-[#2C2D4B]/10"
                              }`}
                            >
                              <span className="text-white font-black text-xl">
                                {idx + 1}
                              </span>
                            </div>
                          </div>
                          <div className="flex-1 min-w-0">
                            {item.isBranchSelection ? (
                              <div className="bg-[#45B6B0]/5 border-2 border-dashed border-[#45B6B0]/20 p-8 rounded-[2rem] no-print transition-all hover:bg-[#45B6B0]/10">
                                <p className="text-xs font-black text-[#45B6B0] mb-6 uppercase flex items-center gap-2 tracking-widest">
                                  <GitBranch size={16} /> 流程分支：請擇一執行
                                </p>
                                <div className="grid grid-cols-1 gap-4">
                                  {item.options?.map((opt) => (
                                    <button
                                      key={opt.id}
                                      onClick={() =>
                                        handleBranchSelect(item.qId, opt.id)
                                      }
                                      className="w-full text-left bg-white p-5 rounded-2xl border border-slate-100 hover:border-[#45B6B0] hover:shadow-xl transition-all group/opt active:scale-98"
                                    >
                                      <div className="flex justify-between items-center mb-1">
                                        <p className="text-[16px] font-black text-[#1F2035]">
                                          {opt.action}
                                        </p>
                                        <ArrowRight
                                          size={14}
                                          className="text-[#45B6B0] opacity-0 group-hover-opt:opacity-100 translate-x-[-10px] group-hover-opt:translate-x-0 transition-all"
                                        />
                                      </div>
                                      <p className="text-xs text-slate-400 font-medium leading-relaxed">
                                        {opt.desc}
                                      </p>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="bg-white p-4 rounded-3xl relative group-hover:bg-slate-50/50 transition-all">
                                {item.isSelectedBranch && (
                                  <button
                                    onClick={() => handleBranchUndo(item.qId)}
                                    className="export-hide-undo absolute right-4 top-4 no-print text-[11px] font-black text-[#45B6B0] hover:text-[#2C2D4B] flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full border border-slate-100 shadow-sm transition-all hover:shadow-md"
                                  >
                                    <RotateCcw size={12} strokeWidth={3} />{" "}
                                    重選路徑
                                  </button>
                                )}
                                <p className="text-[11px] text-slate-400 font-black tracking-[0.2em] mb-3 uppercase">
                                  {item.module}
                                </p>
                                <h3 className="font-black text-[#2C2D4B] text-[1.4rem] tracking-tight mb-4">
                                  {formatTextWithLinks(item.action, true)}
                                </h3>
                                <p className="text-[#6B7280] leading-relaxed font-medium text-[16px] max-w-xl">
                                  {formatTextWithLinks(item.desc, true)}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="md:col-span-5">
                      <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-sm sticky top-10">
                        <div className="flex items-center gap-3 mb-12 pb-5 border-b border-slate-100">
                          <div className="w-10 h-10 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400">
                            <Info size={22} />
                          </div>
                          <h4 className="text-[17px] font-black text-[#2C2D4B] tracking-widest">
                            實用操作指南
                          </h4>
                        </div>
                        <div className="space-y-12">
                          {(answers["q1"] === "是" ||
                            answers["q3"] === "是") && (
                            <div className="relative pl-7 group">
                              <div className="absolute left-0 top-0 bottom-0 w-2 bg-[#b5c7c7] rounded-full"></div>
                              <div className="mb-3">
                                <span
                                  contentEditable
                                  suppressContentEditableWarning
                                  onBlur={(e) =>
                                    handleTipEdit(
                                      "quoteTitle",
                                      e.currentTarget.innerText
                                    )
                                  }
                                  className="text-[17px] font-black text-[#2C2D4B] editable-field block focus:outline-none"
                                >
                                  {customTips.quoteTitle}
                                </span>
                              </div>
                              <p
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={(e) =>
                                  handleTipEdit(
                                    "quoteDesc",
                                    e.currentTarget.innerText
                                  )
                                }
                                className="text-[14px] text-slate-500 leading-relaxed font-medium editable-field focus:outline-none"
                              >
                                {customTips.quoteDesc}
                              </p>
                            </div>
                          )}
                          <div className="relative pl-7 group">
                            <div className="absolute left-0 top-0 bottom-0 w-2 bg-[#d6cfd8] rounded-full"></div>
                            <div className="mb-3">
                              <span
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={(e) =>
                                  handleTipEdit(
                                    "syncTitle",
                                    e.currentTarget.innerText
                                  )
                                }
                                className="text-[17px] font-black text-[#2C2D4B] editable-field block focus:outline-none"
                              >
                                {customTips.syncTitle}
                              </span>
                            </div>
                            <p
                              contentEditable
                              suppressContentEditableWarning
                              onBlur={(e) =>
                                handleTipEdit(
                                  "syncDesc",
                                  e.currentTarget.innerText
                                )
                              }
                              className="text-[14px] text-slate-500 leading-relaxed font-medium editable-field focus:outline-none"
                            >
                              {customTips.syncDesc}
                            </p>
                          </div>
                          {answers["q4"] === "是" && (
                            <div className="relative pl-7 group">
                              <div className="absolute left-0 top-0 bottom-0 w-2 bg-[#f2d5c4] rounded-full"></div>
                              <div className="mb-3">
                                <span
                                  contentEditable
                                  suppressContentEditableWarning
                                  onBlur={(e) =>
                                    handleTipEdit(
                                      "stockTitle",
                                      e.currentTarget.innerText
                                    )
                                  }
                                  className="text-[17px] font-black text-[#2C2D4B] editable-field block focus:outline-none"
                                >
                                  {customTips.stockTitle}
                                </span>
                              </div>
                              <p
                                contentEditable
                                suppressContentEditableWarning
                                onBlur={(e) =>
                                  handleTipEdit(
                                    "stockDesc",
                                    e.currentTarget.innerText
                                  )
                                }
                                className="text-[14px] text-slate-500 leading-relaxed font-medium editable-field focus:outline-none"
                              >
                                {customTips.stockDesc}
                              </p>
                            </div>
                          )}
                        </div>
                        <div className="mt-16 pt-8 border-t border-slate-50 text-center">
                          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                            Product Listing Optimizer
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-5 max-w-md mx-auto px-6 no-print">
                  <button
                    onClick={downloadImage}
                    className="py-5 bg-[#2C2D4B] text-white rounded-[2rem] font-black text-lg hover:bg-[#3E3F6B] shadow-2xl shadow-[#2C2D4B]/20 flex items-center justify-center gap-4 transition-all hover:scale-105 active:scale-95 group"
                  >
                    <Download
                      size={22}
                      className="group-hover:translate-y-0.5 transition-transform"
                    />{" "}
                    導出完整建議報告圖檔
                  </button>
                  <div className="flex gap-4">
                    <button
                      onClick={handleGoBack}
                      className="flex-1 py-4 bg-white text-slate-500 rounded-2xl font-black border-2 border-slate-100 hover:border-[#2C2D4B] hover:text-[#2C2D4B] shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95 text-sm uppercase"
                    >
                      <ChevronLeft size={16} /> 返回調整
                    </button>
                    <button
                      onClick={reset}
                      className="flex-1 py-4 bg-white text-rose-400 rounded-2xl font-black border-2 border-slate-100 hover:border-rose-400 shadow-sm flex items-center justify-center gap-2 transition-all active:scale-95 text-sm uppercase"
                    >
                      <RefreshCcw size={16} /> 重新診斷
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <div className="fixed bottom-6 right-8 flex flex-col items-end gap-1 text-[9px] font-black tracking-[0.25em] text-slate-300 pointer-events-none no-print opacity-60">
        <div className="flex gap-1.5 mb-1">
          <div className="w-6 h-1 rounded-full bg-[#b5c7c7]"></div>
          <div className="w-6 h-1 rounded-full bg-[#d6cfd8]"></div>
          <div className="w-6 h-1 rounded-full bg-[#f2d5c4]"></div>
        </div>
        {VERSION}
      </div>
    </div>
  );
};

export default App;
