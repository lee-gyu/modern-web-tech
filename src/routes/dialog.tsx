import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import {
  Dialog,
  DialogTrigger,
  NonModalDialog,
  closeTopLayer,
  getDialogFeatureSupport,
  type DialogFeatureSupport,
} from '../components/Dialog';

export const Route = createFileRoute('/dialog')({
  staticData: {
    title: '<dialog> 실험실',
  },
  component: DialogLabPage,
});

interface LogEntry {
  id: number;
  time: string;
  message: string;
}

function formatNow(): string {
  return new Date().toLocaleTimeString('ko-KR', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function DialogLabPage() {
  const lightDismissId = useId();
  const confirmDialogId = useId();
  const dirtyFormDialogId = useId();
  const dirtyWarningId = useId();
  const memoInputId = useId();
  const memoHintId = useId();
  const nonModalId = useId();

  const dirtyDialogRef = useRef<HTMLDialogElement | null>(null);
  const discardButtonRef = useRef<HTMLButtonElement | null>(null);

  const [support, setSupport] = useState<DialogFeatureSupport | null>(null);
  const [confirmResult, setConfirmResult] = useState<string>('아직 선택 없음');
  const [draftNote, setDraftNote] = useState('');
  const [savedNote, setSavedNote] = useState('저장된 메모가 없습니다.');
  const [showDiscardGuard, setShowDiscardGuard] = useState(false);
  const [pageClicksWhilePanelOpen, setPageClicksWhilePanelOpen] = useState(0);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);

  const nextLogIdRef = useRef(1);
  const isDirty = draftNote.trim().length > 0;

  useEffect(() => {
    setSupport(getDialogFeatureSupport());
  }, []);

  const appendLog = (message: string) => {
    const id = nextLogIdRef.current++;
    setLogs((prev) => [{ id, time: formatNow(), message }, ...prev].slice(0, 20));
  };

  const handleDirtyCancel = (event: Event) => {
    if (!isDirty) return;
    event.preventDefault();
    setShowDiscardGuard(true);
    appendLog('dirty-form: cancel 차단됨 — 저장되지 않은 변경사항 확인 표시');
    window.requestAnimationFrame(() => {
      discardButtonRef.current?.focus();
    });
  };

  const handleDirtySubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = draftNote.trim();
    setSavedNote(trimmed || '빈 메모가 저장되었습니다.');
    setDraftNote('');
    setShowDiscardGuard(false);
    appendLog(`dirty-form: 저장 완료 ("${trimmed || '빈 메모'}")`);
    if (dirtyDialogRef.current) {
      void closeTopLayer(dirtyDialogRef.current, 'save');
    }
  };

  const handleDiscardChanges = () => {
    setDraftNote('');
    setShowDiscardGuard(false);
    appendLog('dirty-form: 변경사항 버리기 선택');
    if (dirtyDialogRef.current) {
      void closeTopLayer(dirtyDialogRef.current, 'discard');
    }
  };

  const supportItems = support
    ? [
        { label: '<dialog>', supported: support.dialogElement },
        { label: 'closedby', supported: support.closedBy },
        { label: 'command / commandfor', supported: support.invokerCommands },
        { label: 'popover', supported: support.popoverApi },
        {
          label: 'CSS overlay + discrete display',
          supported:
            support.topLayerOverlay && support.discreteDisplayTransition,
        },
      ]
    : [];

  return (
    <>
      <section className="page-hero">
        <span className="page-hero__eyebrow">HTML Top Layer</span>
        <h1 className="page-hero__title">
          <code>&lt;dialog&gt;</code> 컴포넌트 실험실
        </h1>
        <p className="page-hero__lead">
          네이티브 <code>&lt;dialog&gt;</code> 요소와 Invoker Commands,{' '}
          <code>closedby</code>, <code>@starting-style</code>,{' '}
          <code>overscroll-behavior</code>를 조합한 4가지 패턴을 직접
          테스트해보세요.
        </p>
      </section>

      <section className="support-panel">
        <h2 className="support-panel__title">
          현재 브라우저 네이티브 기능 지원 상태
        </h2>
        <ul className="badge-list">
          {supportItems.map((item) => (
            <li
              key={item.label}
              className={`badge ${item.supported ? 'badge--supported' : 'badge--fallback'}`}
            >
              <span>{item.label}</span>
              <span>{item.supported ? '네이티브' : '폴백 활성'}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="visually-hidden">다이얼로그 데모 목록</h2>

        <div className="card-grid">
          {/* 1. Light-dismiss modal + Invoker Commands */}
          <article className="card">
            <div className="card__header">
              <h3 className="card__title">1. 라이트 디스미스 모달</h3>
              <span className="badge">closedby=&quot;any&quot;</span>
            </div>
            <p className="card__description">
              JS 클릭 핸들러 없이 <code>command=&quot;show-modal&quot;</code>과{' '}
              <code>commandfor</code>로 열리고, 배경 클릭이나 <kbd>Esc</kbd>로
              닫힙니다. 모달이 열린 상태에서 배경 위를 스크롤해도 페이지가
              스크롤되지 않습니다.
            </p>
            <div className="card__actions">
              <DialogTrigger targetId={lightDismissId}>
                라이트 디스미스 모달 열기
              </DialogTrigger>
            </div>
          </article>

          {/* 2. Destructive confirmation with <form method="dialog"> */}
          <article className="card">
            <div className="card__header">
              <h3 className="card__title">2. 삭제 확인 &amp; returnValue</h3>
              <span className="badge">method=&quot;dialog&quot;</span>
            </div>
            <p className="card__description">
              <code>&lt;form method=&quot;dialog&quot;&gt;</code>로 버튼의{' '}
              <code>value</code>를 <code>dialog.returnValue</code>로 전달하며,
              안전한 동작(취소)에 <code>autoFocus</code>를 배치합니다. 닫힌 뒤{' '}
              <code>returnValue</code>를 초기화해 <kbd>Esc</kbd> 닫힘과
              구분합니다.
            </p>
            <div className="status-callout" aria-live="polite">
              최근 결과: <strong>{confirmResult}</strong>
            </div>
            <div className="card__actions">
              <DialogTrigger
                targetId={confirmDialogId}
                className="btn btn--danger-outline"
              >
                삭제 확인 모달 열기
              </DialogTrigger>
            </div>
          </article>

          {/* 3. Unsaved changes guard with closedby="none" + request-close */}
          <article className="card">
            <div className="card__header">
              <h3 className="card__title">3. 미저장 변경사항 보호</h3>
              <span className="badge">closedby=&quot;none&quot;</span>
            </div>
            <p className="card__description">
              텍스트를 입력한 뒤 <kbd>Esc</kbd>나 취소(
              <code>command=&quot;request-close&quot;</code>)를 누르면{' '}
              <code>cancel</code> 이벤트로 닫힘을 차단하고, 기존 버튼 위치를
              움직이지 않은 채 버리기 확인을 표시합니다.
            </p>
            <div className="status-callout" aria-live="polite">
              저장된 메모: <strong>{savedNote}</strong>
            </div>
            <div className="card__actions">
              <DialogTrigger
                targetId={dirtyFormDialogId}
                className="btn btn--secondary"
              >
                메모 작성 모달 열기
              </DialogTrigger>
            </div>
          </article>

          {/* 4. Non-modal <dialog popover="manual"> */}
          <article className="card">
            <div className="card__header">
              <h3 className="card__title">4. 비모달 Top Layer 패널</h3>
              <span className="badge">&lt;dialog popover&gt;</span>
            </div>
            <p className="card__description">
              <code>&lt;dialog popover=&quot;manual&quot;&gt;</code>을 사용하면
              패널이 Top Layer에 떠 있는 동안에도 배경 페이지의 버튼과 입력을
              그대로 조작할 수 있습니다.
            </p>
            <div className="status-callout" aria-live="polite">
              패널 상태: <strong>{isInspectorOpen ? '열림' : '닫힘'}</strong>{' '}
              · 배경 클릭 횟수: <strong>{pageClicksWhilePanelOpen}</strong>
            </div>
            <div className="card__actions">
              <DialogTrigger
                targetId={nonModalId}
                command="toggle-popover"
                className="btn btn--secondary"
              >
                비모달 패널 토글
              </DialogTrigger>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setPageClicksWhilePanelOpen((count) => count + 1)}
              >
                배경 상호작용 테스트 (+1)
              </button>
            </div>
          </article>
        </div>
      </section>

      <section className="event-log">
        <div className="event-log__header">
          <h2 className="event-log__title">다이얼로그 이벤트 로그</h2>
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setLogs([])}
            disabled={logs.length === 0}
          >
            로그 비우기
          </button>
        </div>

        {logs.length === 0 ? (
          <p className="event-log__empty">
            위의 다이얼로그를 열고 닫으면 <code>cancel</code> 및{' '}
            <code>close (returnValue)</code> 이벤트가 여기에 기록됩니다.
          </p>
        ) : (
          <ol className="event-log__list">
            {logs.map((entry) => (
              <li key={entry.id} className="event-log__item">
                <span>{entry.message}</span>
                <time className="event-log__time">{entry.time}</time>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="scroll-sandbox">
        <h2 className="scroll-sandbox__title">배경 스크롤 차단 테스트 영역</h2>
        <p className="scroll-sandbox__copy">
          <code>dialog:modal</code>과 <code>dialog::backdrop</code>에{' '}
          <code>overscroll-behavior: contain</code>(및 backdrop의{' '}
          <code>overflow: hidden</code>)이 적용되어 있어, <code>html</code>/
          <code>body</code>의 스크롤바를 숨기지 않고도 모달 뒤 페이지 스크롤
          체이닝을 막습니다. 페이지를 조금 스크롤한 뒤 모달을 열고 배경 위에서
          휠을 굴려보세요.
        </p>
      </section>

      {/* Dialog 1: Light-dismiss modal */}
      <Dialog
        id={lightDismissId}
        title="네이티브 라이트 디스미스 모달"
        description="배경(::backdrop)을 클릭하거나 Esc 키를 눌러 닫을 수 있습니다."
        closedBy="any"
        onClose={(value) => {
          appendLog(
            `light-dismiss: 닫힘 (returnValue="${value || '(비어 있음)'}")`,
          );
        }}
      >
        <p className="mwt-dialog__text">
          이 모달은 <code>showModal()</code>과 동일한 네이티브 Top Layer 상태로
          열리며, 배경 문서는 자동으로 <code>inert</code> 처리되고 포커스가
          모달 내부로 제한됩니다. 닫히면 브라우저가 포커스를 원래 트리거
          버튼으로 되돌립니다.
        </p>
        <p className="mwt-dialog__text--muted">
          Safari 등 <code>closedby</code>를 아직 지원하지 않는 브라우저에서는
          포인터 좌표 기반 폴백(<code>pointerdown</code> +{' '}
          <code>pointerup</code> 모두 외부일 때만 닫힘)이 자동으로 동작합니다.
        </p>
        <div className="mwt-dialog__actions">
          <DialogTrigger
            targetId={lightDismissId}
            command="close"
            className="btn btn--primary"
            autoFocus
          >
            확인하고 닫기
          </DialogTrigger>
        </div>
      </Dialog>

      {/* Dialog 2: Destructive confirmation using <form method="dialog"> */}
      <Dialog
        id={confirmDialogId}
        title="실험 항목을 삭제할까요?"
        description="삭제 후에는 복구할 수 없습니다. Esc로 닫으면 returnValue는 빈 문자열이 됩니다."
        onClose={(value) => {
          const label =
            value === 'delete'
              ? 'delete (삭제 실행)'
              : value === 'cancel'
                ? 'cancel (취소 버튼)'
                : '"" (선택 없이 Esc로 닫힘)';
          setConfirmResult(label);
          appendLog(`confirm-dialog: 닫힘 → returnValue=${label}`);
        }}
      >
        <form method="dialog" className="mwt-dialog__form">
          <p className="mwt-dialog__text">
            파괴적 확인 대화상자에서는 실수로 <kbd>Enter</kbd>를 눌러도 안전하도록
            <strong> 취소 버튼에 autoFocus</strong>를 부여하는 것이 표준 접근성
            권장사항입니다.
          </p>
          <div className="mwt-dialog__actions">
            <button
              type="submit"
              value="cancel"
              className="btn btn--secondary"
              autoFocus
            >
              취소
            </button>
            <button type="submit" value="delete" className="btn btn--danger">
              삭제
            </button>
          </div>
        </form>
      </Dialog>

      {/* Dialog 3: Unsaved-changes guard (closedby="none" + request-close + cancel) */}
      <Dialog
        id={dirtyFormDialogId}
        ref={dirtyDialogRef}
        title="빠른 메모 작성"
        description="입력값이 있는 상태에서 닫으려고 하면 변경사항 보호 경고가 나타납니다."
        closedBy="none"
        onCancel={handleDirtyCancel}
        onClose={(value) => {
          setShowDiscardGuard(false);
          appendLog(
            `dirty-form: 닫힘 (returnValue="${value || '(비어 있음)'}")`,
          );
        }}
      >
        <form onSubmit={handleDirtySubmit} className="mwt-dialog__form">
          <div className="field">
            <label htmlFor={memoInputId} className="field__label">
              메모 내용
            </label>
            <span id={memoHintId} className="field__hint">
              한 글자 이상 입력한 뒤 Esc 또는 취소 버튼을 눌러보세요.
            </span>
            <textarea
              id={memoInputId}
              className="field__textarea"
              aria-describedby={memoHintId}
              value={draftNote}
              onChange={(event) => {
                setDraftNote(event.target.value);
                if (showDiscardGuard && event.target.value.trim().length === 0) {
                  setShowDiscardGuard(false);
                }
              }}
              placeholder="예: @starting-style 진입 애니메이션 확인"
              autoFocus
            />
          </div>

          {/* Space reserved with visibility so existing controls never shift under the pointer */}
          <p
            id={dirtyWarningId}
            className="mwt-dialog__guard-warning"
            data-visible={showDiscardGuard ? 'true' : 'false'}
          >
            저장되지 않은 변경사항이 있습니다. 계속 닫으려면 &quot;변경사항
            버리기&quot;를 선택하세요.
          </p>

          <div className="mwt-dialog__actions">
            {/* Placed first in a right-aligned row so Cancel/Save buttons never shift position */}
            <button
              ref={discardButtonRef}
              type="button"
              className="btn btn--danger-outline mwt-dialog__discard-slot"
              data-visible={showDiscardGuard ? 'true' : 'false'}
              aria-describedby={dirtyWarningId}
              onClick={handleDiscardChanges}
            >
              변경사항 버리기
            </button>
            <DialogTrigger
              targetId={dirtyFormDialogId}
              command="request-close"
              className="btn btn--secondary"
            >
              취소
            </DialogTrigger>
            <button type="submit" className="btn btn--primary">
              저장
            </button>
          </div>
        </form>
      </Dialog>

      {/* Dialog 4: Non-modal <dialog popover="manual"> */}
      <NonModalDialog
        id={nonModalId}
        title="비모달 인스펙터 패널"
        description="열린 상태에서도 배경 페이지 조작이 가능합니다."
        popoverMode="manual"
        onToggle={(open) => {
          setIsInspectorOpen(open);
          appendLog(`non-modal-dialog: ${open ? '열림' : '닫힘'}`);
        }}
      >
        <p className="mwt-dialog__text--compact">
          배경 상호작용 카운터: <strong>{pageClicksWhilePanelOpen}</strong>
        </p>
        <p className="mwt-dialog__text--subtle">
          내부 닫기 버튼(<code>command=&quot;hide-popover&quot;</code>)으로 닫으면
          포커스 손실을 막기 위해 원래 트리거 버튼으로 포커스를 복구합니다.
        </p>
        <div className="mwt-dialog__actions">
          <DialogTrigger
            targetId={nonModalId}
            command="hide-popover"
            className="btn btn--secondary"
          >
            패널 닫기
          </DialogTrigger>
        </div>
      </NonModalDialog>
    </>
  );
}
