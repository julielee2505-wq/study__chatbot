import { useState, useRef, useEffect } from "react";

const SUBJECTS = ["국어", "영어", "수학", "사회", "과학"];
const GRADE_TIME = { 1:2,2:3,3:4,4:5,5:6,6:7,7:8,8:9,9:10 };

const strategies = {
  국어: g => g >= 4 ? "주 1회 시간 재서 모의고사 + 기출 분석 추천" : "주 3회 모의고사 + N제 병행 추천",
  영어: g => g >= 4 ? "단어 암기 및 기출 독해 반복 추천" : g === 3 ? "듣기 + 기출 분석 병행 추천" : "사설 모의고사 및 고난도 독해 추천",
  수학: g => g >= 4 ? "기출 분석 반복 필요" : g === 3 ? "N제와 기출 병행 추천" : "사설 모의고사 및 고난도 문제 풀이 추천",
  사회: g => g >= 4 ? "개념 복습 및 기출 반복 추천" : g === 3 ? "기출 + 실전 문제 병행 추천" : "사설 모의고사 및 시간 관리 연습 추천",
  과학: g => g >= 4 ? "개념 복습 및 단원별 기출 분석 추천" : g === 3 ? "N제와 기출 병행 추천" : "킬러 문제 및 사설 모의고사 추천",
};

const gradeComment = g => {
  if (g === 1) return "아주 잘하고 있어!";
  if (g <= 3) return "잘하고 있지만 조금 더 올려보자!";
  if (g <= 6) return "조금 더 열심히 공부해야 해!";
  return "집중 관리가 필요해!";
};

function computeFinalResults(examGrade, weeklyStudy, dailyResults) {
  const totalTime = Object.values(weeklyStudy).reduce((a,b)=>a+b,0) || 1;
  const goalRate = dailyResults.reduce((a,b)=>a+b,0) / 7;
  let score = 100 * goalRate;
  for (const s of SUBJECTS) {
    const ratio = weeklyStudy[s] / totalTime;
    const g = examGrade[s];
    if (g >= 7 && ratio < 0.15) score -= 5;
    else if (g === 1 && ratio > 0.4) score -= 3;
    else if (g >= 2 && g <= 6 && ratio < 0.1) score -= 2;
  }
  score = Math.max(0, Math.min(100, score));
  return { totalTime, goalRate, score };
}

function buildDiagnosis(examGrade, currentTime) {
  const avg = (SUBJECTS.reduce((a,s)=>a+examGrade[s],0)/5).toFixed(1);
  const totalRec = SUBJECTS.reduce((a,s)=>a+GRADE_TIME[examGrade[s]],0);
  const extra = totalRec - currentTime;
  const gMax = Math.max(...Object.values(examGrade));
  const gMin = Math.min(...Object.values(examGrade));
  const gap = gMax - gMin;
  const totalGr = SUBJECTS.reduce((a,s)=>a+examGrade[s],0);
  const parts = [];

  parts.push({ type:"header", text:"[초기 맞춤형 진단]" });
  parts.push({ type:"line", text:`현재 평균 등급은 **${avg}등급**이야.` });
  SUBJECTS.forEach(s => parts.push({ type:"bullet", text:`${s} (${examGrade[s]}등급): ${gradeComment(examGrade[s])}` }));

  parts.push({ type:"header", text:"[공부시간 분석]" });
  parts.push({ type:"bullet", text:`권장 주간 공부시간: **${totalRec}시간**` });
  parts.push({ type:"bullet", text:`현재 주간 공부시간: **${currentTime}시간**` });
  parts.push({ type:"line", text: extra > 0 ? `일주일에 **${extra}시간** 더 공부하는 걸 추천해!` : `현재 공부시간이 권장 기준을 충족하고 있어!` });

  parts.push({ type:"header", text:"[학습 불균형 분석]" });
  parts.push({ type:"line", text: gap >= 4 ? "과목 간 학습 불균형이 **심한** 상태야." : gap >= 2 ? "일부 과목 **편중** 학습 경향이 있어." : "비교적 **균형** 있는 학습 상태야!" });
  parts.push({ type:"line", text:`과목 간 등급 차이: **${gap}**` });

  parts.push({ type:"header", text:"[추천 공부 비율]" });
  SUBJECTS.forEach(s => { const r = Math.round((examGrade[s]/totalGr)*100); parts.push({ type:"bullet", text:`${s}: **${r}%**` }); });

  parts.push({ type:"header", text:"[과목별 학습 전략]" });
  SUBJECTS.forEach(s => parts.push({ type:"bullet", text:`${s}: ${strategies[s](examGrade[s])}` }));
  return parts;
}

function buildFinalReport(examGrade, weeklyStudy, dailyResults) {
  const { totalTime, goalRate, score } = computeFinalResults(examGrade, weeklyStudy, dailyResults);
  const parts = [];

  parts.push({ type:"header", text:"[목표 달성 분석]" });
  parts.push({ type:"line", text: goalRate >= 0.8 ? "목표를 꾸준히 잘 지켰어! 아주 좋은 습관이야." : goalRate >= 0.5 ? "목표를 어느 정도 지켰지만 조금 더 꾸준함이 필요해!" : "목표 달성률이 낮아. 공부 시간을 더 안정적으로 확보해야 해!" });

  parts.push({ type:"header", text:"[과목 공부량 평가]" });
  SUBJECTS.forEach(s => {
    const ratio = weeklyStudy[s] / totalTime;
    const g = examGrade[s];
    let msg;
    if (g >= 7 && ratio >= 0.2) msg = "취약과목임에도 충분한 공부량을 보여주고 있어!";
    else if (g >= 7 && ratio < 0.2) msg = "취약과목인데 공부 시간이 부족해!";
    else if (g === 1 && ratio > 0.35) msg = "이미 높은 성적이니 다른 과목에도 시간을 투자해봐!";
    else if (g <= 6 && ratio < 0.12) msg = "현재 성적에 비해 공부 비중이 조금 부족한 편이야!";
    else if (g <= 6 && ratio > 0.35) msg = "한 과목에 너무 집중하고 있어. 균형을 맞춰봐!";
    else msg = "공부 비율이 적절한 편이야!";
    parts.push({ type:"bullet", text:`${s}: ${msg}` });
  });

  parts.push({ type:"score", score: score.toFixed(1) });
  const overall = score >= 80 ? "매우 좋은 학습 패턴을 유지하고 있어!" : score >= 60 ? "괜찮지만 조금 더 균형 있는 공부가 필요해!" : "공부량을 늘리고 꾸준한 학습 습관을 만드는 것이 중요해!";
  parts.push({ type:"line", text: overall });
  parts.push({ type:"tip", text:"취약 과목에만 과도하게 집중하기보다 균형 있는 학습 전략을 유지하는 것이 중요해!" });
  return parts;
}

function getInit() {
  return {
    phase: "grades",
    subjectIdx: 0,
    examGrade: {},
    currentTime: null,
    dailyGoal: null,
    day: 1,
    daySubIdx: 0,
    dayStudy: {},
    weeklyStudy: Object.fromEntries(SUBJECTS.map(s=>[s,0])),
    dailyResults: [],
  };
}

function processInput(state, raw, setState, push) {
  const val = raw.trim();
  const int = parseInt(val);
  const num = parseFloat(val);
  const { phase, subjectIdx, examGrade, day, daySubIdx, dayStudy, dailyResults, weeklyStudy } = state;

  const say = (parts, prompt) => push({ type:"bot", parts, prompt });
  const err = (msg) => push({ type:"bot", parts:[{type:"line",text:msg}], prompt:null });

  if (phase === "done") {
    if (val === "처음부터") {
      setState({ ...getInit() });
      push({ type:"bot", parts:[{type:"line",text:"새로운 분석을 시작할게!"}], prompt:"국어 등급을 입력해줘! (1~9)" });
    } else {
      err("'처음부터' 라고 입력하면 다시 시작할 수 있어!");
    }
    return;
  }

  if (phase === "grades") {
    if (isNaN(int) || int < 1 || int > 9) { err("1~9 사이 숫자를 입력해줘!"); return; }
    const newG = { ...examGrade, [SUBJECTS[subjectIdx]]: int };
    const next = subjectIdx + 1;
    if (next < SUBJECTS.length) {
      setState(s => ({ ...s, examGrade: newG, subjectIdx: next }));
      push({ type:"bot", parts:[], prompt:`${SUBJECTS[next]} 등급을 입력해줘! (1~9)` });
    } else {
      setState(s => ({ ...s, examGrade: newG, phase:"cur_time" }));
      push({ type:"bot", parts:[], prompt:"현재 일주일 총 공부시간을 입력해줘! (시간 단위, 0~168시간)" });
    }
    return;
  }

  if (phase === "cur_time") {
    if (isNaN(num) || num < 0 || num > 168) { err("0~168 사이 숫자를 입력해줘!"); return; }
    setState(s => ({ ...s, currentTime: num, phase:"daily_goal" }));
    push({ type:"bot", parts:[], prompt:"하루 목표 공부시간을 입력해줘! (분 단위, 예: 180)" });
    return;
  }

  if (phase === "daily_goal") {
    if (isNaN(int) || int <= 0 || int > 1440) { err("1~1440 사이 숫자를 입력해줘! (하루는 1440분이야)"); return; }
    const diagParts = buildDiagnosis(examGrade, state.currentTime);
    setState(s => ({
      ...s, dailyGoal: int, phase:"day_input",
      day:1, daySubIdx:0, dayStudy:{},
      weeklyStudy: Object.fromEntries(SUBJECTS.map(sub=>[sub,0])),
      dailyResults:[],
    }));
    say(
      [...diagParts, { type:"line", text:"이제 **7일 학습**을 함께 기록해보자!" }],
      `1일차 - ${SUBJECTS[0]} 공부 시간(분)을 입력해줘!`
    );
    return;
  }

  if (phase === "day_input") {
    if (isNaN(int) || int < 0 || int > 1440) { err("0~1440 사이 숫자를 입력해줘!"); return; }
    const newDs = { ...dayStudy, [SUBJECTS[daySubIdx]]: int };
    const nextSub = daySubIdx + 1;

    if (nextSub < SUBJECTS.length) {
      setState(s => ({ ...s, dayStudy: newDs, daySubIdx: nextSub }));
      push({ type:"bot", parts:[], prompt:`${SUBJECTS[nextSub]} 공부 시간(분)을 입력해줘!` });
    } else {
      const dayTotal = Object.values(newDs).reduce((a,b)=>a+b,0);
      const best = Object.entries(newDs).sort((a,b)=>b[1]-a[1])[0][0];
      const achieved = dayTotal >= state.dailyGoal;
      const newResults = [...dailyResults, achieved ? 1 : 0];
      const newWeekly = Object.fromEntries(SUBJECTS.map(s => [s, weeklyStudy[s] + newDs[s]]));
      const nextDay = day + 1;

      const dayParts = [
        { type:"line", text:`오늘은 **${best}** 위주로 공부했구나!` },
        { type:"line", text:`총 공부시간: **${dayTotal}분**` },
        { type:"line", text: achieved ? "하루 목표시간을 지켰어! 내일도 이대로 열심히 하자!" : "하루 목표시간을 지키지 못했어. 내일은 조금 더 집중해보자!" },
      ];

      if (nextDay <= 7) {
        setState(s => ({ ...s, dayStudy:{}, daySubIdx:0, dailyResults:newResults, weeklyStudy:newWeekly, day:nextDay }));
        say(dayParts, `${nextDay}일차 - ${SUBJECTS[0]} 공부 시간(분)을 입력해줘!`);
      } else {
        const finalParts = buildFinalReport(examGrade, newWeekly, newResults);
        setState(s => ({ ...getInit(), phase:"done" }));
        say(
          [...dayParts, { type:"divider" }, ...finalParts],
          "다시 분석하려면 '처음부터' 라고 입력해줘!"
        );
      }
    }
    return;
  }
}

function RichText({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**")
          ? <strong key={i}>{p.slice(2,-2)}</strong>
          : p
      )}
    </span>
  );
}

function BotBubble({ parts, prompt }) {
  return (
    <div className="bot-bubble">
      {parts.map((p, i) => {
        if (p.type === "header") return <div key={i} className="msg-header"><RichText text={p.text} /></div>;
        if (p.type === "bullet") return (
          <div key={i} className="msg-bullet">
            <span className="bullet-dot">-</span>
            <RichText text={p.text} />
          </div>
        );
        if (p.type === "divider") return <div key={i} className="msg-divider" />;
        if (p.type === "score") return (
          <div key={i} className="score-box">
            <div className="score-label">이번 주 공부 점수</div>
            <div className="score-num">{p.score}<span className="score-unit">점</span></div>
          </div>
        );
        if (p.type === "tip") return <div key={i} className="tip-box"><RichText text={p.text} /></div>;
        return <div key={i} className="msg-line"><RichText text={p.text} /></div>;
      })}
      {prompt && <div className="msg-prompt"><RichText text={prompt} /></div>}
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState(getInit());
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const inited = useRef(false);

  const push = (msg) => setMessages(p => [...p, msg]);

  useEffect(() => {
    if (inited.current) return;
    inited.current = true;
    setMessages([{
      type:"bot",
      parts:[
        { type:"line", text:"안녕! 나는 **AI 학습 분석 챗봇**이야!" },
        { type:"line", text:"수능 7일 학습 패턴을 분석해서 맞춤형 피드백을 줄게." },
      ],
      prompt:"먼저 과목별 등급을 입력해보자!\n국어 등급은? (1~9)"
    }]);
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior:"smooth" });
  }, [messages, loading]);

  const send = () => {
    const v = input.trim();
    if (!v || loading) return;
    setMessages(p => [...p, { type:"user", text:v }]);
    setInput("");
    setLoading(true);
    setTimeout(() => {
      processInput(state, v, setState, push);
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }, 280);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .app {
          min-height: 100vh;
          background: #f0f4ff;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
          font-family: 'Noto Sans KR', sans-serif;
        }

        .card {
          width: 100%;
          max-width: 500px;
          height: 88vh;
          max-height: 760px;
          background: #ffffff;
          border-radius: 20px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: 0 8px 40px rgba(99,102,241,0.15);
          border: 1px solid #e0e7ff;
        }

        .topbar {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 16px 20px;
          display: flex;
          align-items: center;
          gap: 12px;
          flex-shrink: 0;
        }
        .topbar-icon {
          width: 36px; height: 36px;
          background: rgba(255,255,255,0.2);
          border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          font-size: 14px; color: white; font-weight: 700;
        }
        .topbar-title { color: #fff; font-size: 15px; font-weight: 700; }
        .topbar-sub { color: rgba(255,255,255,0.75); font-size: 11px; margin-top: 2px; }
        .online-dot {
          margin-left: auto;
          width: 9px; height: 9px;
          background: #86efac;
          border-radius: 50%;
        }

        .day-bar {
          display: flex; gap: 5px;
          justify-content: center;
          padding: 8px 0 4px;
          flex-shrink: 0;
          background: #f8faff;
          border-bottom: 1px solid #e0e7ff;
        }
        .day-pip {
          width: 32px; height: 6px;
          border-radius: 3px;
          background: #e2e8f0;
          transition: background 0.4s;
        }
        .day-pip.done { background: linear-gradient(90deg,#667eea,#764ba2); }
        .day-pip.active { background: #a78bfa; }

        .messages {
          flex: 1; overflow-y: auto;
          padding: 16px 14px;
          display: flex; flex-direction: column; gap: 10px;
          background: #f8faff;
        }
        .messages::-webkit-scrollbar { width: 3px; }
        .messages::-webkit-scrollbar-thumb { background: #c7d2fe; border-radius: 2px; }

        .row { display: flex; }
        .row.bot { justify-content: flex-start; }
        .row.user { justify-content: flex-end; }

        .avatar {
          width: 30px; height: 30px;
          border-radius: 10px;
          background: linear-gradient(135deg,#667eea,#764ba2);
          display: flex; align-items: center; justify-content: center;
          font-size: 11px; color: white; font-weight: 700;
          flex-shrink: 0; margin-right: 8px; margin-top: 2px;
        }

        .bot-bubble {
          background: #fff;
          border: 1px solid #e8eaf6;
          border-radius: 4px 16px 16px 16px;
          padding: 12px 14px;
          max-width: 82%;
          font-size: 13.5px;
          line-height: 1.7;
          color: #374151;
          box-shadow: 0 2px 8px rgba(99,102,241,0.06);
          animation: fadeUp 0.3s ease;
        }
        .user-bubble {
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: #fff;
          border-radius: 16px 4px 16px 16px;
          padding: 10px 14px;
          max-width: 70%;
          font-size: 13.5px;
          line-height: 1.6;
          box-shadow: 0 2px 12px rgba(102,126,234,0.25);
          animation: fadeUp 0.3s ease;
        }

        @keyframes fadeUp {
          from { opacity:0; transform:translateY(6px); }
          to   { opacity:1; transform:translateY(0); }
        }

        .msg-header {
          font-size: 12.5px; font-weight: 700;
          color: #6366f1;
          margin: 10px 0 4px;
          padding-bottom: 4px;
          border-bottom: 1.5px solid #e0e7ff;
        }
        .msg-header:first-child { margin-top: 0; }
        .msg-line { margin: 3px 0; }
        .msg-bullet { display:flex; gap:6px; margin:3px 0; padding-left:2px; }
        .bullet-dot { color:#a78bfa; flex-shrink:0; }
        .msg-divider {
          height: 1px;
          background: linear-gradient(90deg,transparent,#c7d2fe,transparent);
          margin: 10px 0;
        }
        .msg-prompt {
          margin-top: 10px; padding: 9px 12px;
          background: #eef2ff;
          border-radius: 10px;
          color: #4338ca; font-size: 13px;
          border-left: 3px solid #818cf8;
        }
        .score-box {
          text-align: center; padding: 14px;
          background: #eef2ff;
          border-radius: 12px;
          border: 1.5px solid #c7d2fe;
          margin: 10px 0;
        }
        .score-label { font-size: 12px; color: #6b7280; }
        .score-num { font-size: 36px; font-weight: 700; color: #4f46e5; line-height: 1.3; }
        .score-unit { font-size: 18px; color: #7c3aed; margin-left: 2px; }
        .tip-box {
          background: #fefce8;
          border-radius: 10px;
          padding: 9px 12px;
          font-size: 12.5px; color: #92400e;
          margin-top: 8px;
          border-left: 3px solid #fbbf24;
        }

        .typing { display:flex; gap:4px; padding:4px 2px; }
        .dot { width:7px;height:7px;border-radius:50%;background:#c7d2fe;animation:blink 1.2s infinite; }
        .dot:nth-child(2){animation-delay:.2s}
        .dot:nth-child(3){animation-delay:.4s}
        @keyframes blink{0%,80%,100%{opacity:.25;transform:scale(.8)}40%{opacity:1;transform:scale(1)}}

        .inputbar {
          padding: 12px 14px 14px;
          border-top: 1px solid #e0e7ff;
          display: flex; gap: 8px;
          background: #fff;
          flex-shrink: 0;
        }
        .chat-input {
          flex: 1; padding: 11px 15px;
          border: 1.5px solid #c7d2fe;
          border-radius: 14px;
          font-family: 'Noto Sans KR', sans-serif;
          font-size: 14px; color: #374151;
          background: #f8faff; outline: none;
          transition: border 0.2s;
        }
        .chat-input:focus { border-color: #818cf8; background: #fff; }
        .send-btn {
          width: 44px; height: 44px;
          border-radius: 12px;
          background: linear-gradient(135deg,#667eea,#764ba2);
          border: none; cursor: pointer;
          font-size: 18px; color: white;
          display: flex; align-items: center; justify-content: center;
          transition: transform 0.15s;
        }
        .send-btn:hover { transform: scale(1.05); }
        .send-btn:active { transform: scale(0.95); }
      `}</style>

      <div className="app">
        <div className="card">
          <div className="topbar">
            <div className="topbar-icon">AI</div>
            <div>
              <div className="topbar-title">AI 학습 분석 챗봇</div>
              <div className="topbar-sub">수능 맞춤형 7일 학습 코치</div>
            </div>
            <div className="online-dot" />
          </div>

          {state.phase === "day_input" && (
            <div className="day-bar">
              {Array.from({length:7},(_,i)=>(
                <div key={i} className={`day-pip ${i < state.dailyResults.length ? "done" : i === state.dailyResults.length ? "active" : ""}`} />
              ))}
            </div>
          )}

          <div className="messages">
            {messages.map((msg, i) => (
              <div key={i} className={`row ${msg.type}`}>
                {msg.type === "bot" && <div className="avatar">AI</div>}
                {msg.type === "bot"
                  ? <BotBubble parts={msg.parts} prompt={msg.prompt} />
                  : <div className="user-bubble">{msg.text}</div>
                }
              </div>
            ))}
            {loading && (
              <div className="row bot">
                <div className="avatar">AI</div>
                <div className="bot-bubble">
                  <div className="typing">
                    <div className="dot"/><div className="dot"/><div className="dot"/>
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <div className="inputbar">
            <input
              ref={inputRef}
              className="chat-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key==="Enter" && send()}
              placeholder="숫자 또는 텍스트 입력..."
            />
            <button className="send-btn" onClick={send}>↑</button>
          </div>
        </div>
      </div>
    </>
  );
}
