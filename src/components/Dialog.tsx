import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';
import './Dialog.css';

export type DialogClosedBy = 'any' | 'closerequest' | 'none';

export type DialogCommand =
  | 'show-modal'
  | 'close'
  | 'request-close'
  | 'toggle-popover'
  | 'show-popover'
  | 'hide-popover';

export interface DialogFeatureSupport {
  dialogElement: boolean;
  closedBy: boolean;
  invokerCommands: boolean;
  popoverApi: boolean;
  topLayerOverlay: boolean;
  discreteDisplayTransition: boolean;
}

let supportsDisplayTransitionCache: boolean | undefined;

/**
 * Reliably detects discrete `display` transition support.
 * Firefox 129+ reports `CSS.supports('transition-behavior', 'allow-discrete') === true`
 * even when `display` does not actually transition, so we probe computed style directly.
 */
export function canTransitionDisplay(): boolean {
  if (supportsDisplayTransitionCache !== undefined) {
    return supportsDisplayTransitionCache;
  }
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }

  const probe = document.createElement('div');
  probe.style.cssText =
    'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransitionCache = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransitionCache;
}

/**
 * Checks whether the browser supports pure-CSS top-layer exit animations
 * (requires both CSS `overlay` and discrete `display` transitions).
 */
export function supportsTopLayerExit(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.CSS?.supports?.('overlay', 'auto')) &&
    canTransitionDisplay()
  );
}

/**
 * Inspects native browser support for modern `<dialog>` platform capabilities.
 */
export function getDialogFeatureSupport(): DialogFeatureSupport {
  if (typeof window === 'undefined') {
    return {
      dialogElement: false,
      closedBy: false,
      invokerCommands: false,
      popoverApi: false,
      topLayerOverlay: false,
      discreteDisplayTransition: false,
    };
  }

  return {
    dialogElement: typeof HTMLDialogElement !== 'undefined',
    closedBy:
      typeof HTMLDialogElement !== 'undefined' &&
      'closedBy' in HTMLDialogElement.prototype,
    invokerCommands:
      typeof HTMLButtonElement !== 'undefined' &&
      'commandForElement' in HTMLButtonElement.prototype,
    popoverApi:
      typeof HTMLElement !== 'undefined' &&
      Object.hasOwn(HTMLElement.prototype, 'popover'),
    topLayerOverlay: Boolean(window.CSS?.supports?.('overlay', 'auto')),
    discreteDisplayTransition: canTransitionDisplay(),
  };
}

/**
 * Closes a `<dialog>` (modal or popover), animating out via `[data-closing]`
 * on browsers that lack native `overlay` / discrete `display` transitions.
 */
export async function closeTopLayer(
  dialog: HTMLDialogElement,
  returnValue?: string,
): Promise<void> {
  const isPopover = dialog.hasAttribute('popover');

  if (!supportsTopLayerExit()) {
    if (dialog.hasAttribute('data-closing')) return;
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 2000);
        }),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }

  if (isPopover) {
    if (typeof dialog.hidePopover === 'function') {
      dialog.hidePopover();
    }
  } else if (dialog.open) {
    dialog.close(returnValue);
  }
}

function isPointerOutsideDialog(
  event: PointerEvent,
  dialog: HTMLDialogElement,
): boolean {
  const rect = dialog.getBoundingClientRect();
  return (
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom
  );
}

function assignRef<T>(ref: Ref<T> | undefined, value: T | null): void {
  if (!ref) return;
  if (typeof ref === 'function') {
    ref(value);
  } else {
    ref.current = value;
  }
}

function CloseIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export interface DialogTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** Target `<dialog>` element `id` wired via Invoker Commands (`commandfor`). */
  targetId: string;
  /** Built-in Invoker Command action (defaults to `"show-modal"`). */
  command?: DialogCommand;
  children: ReactNode;
}

/**
 * Declarative button trigger powered by the HTML Invoker Commands API
 * (`command` + `commandfor`). Always sets `type="button"` so it works safely
 * even when placed inside a `<form>`.
 */
export function DialogTrigger({
  targetId,
  command = 'show-modal',
  className = 'btn btn--primary',
  children,
  ...rest
}: DialogTriggerProps) {
  const invokerAttrs = {
    command,
    commandfor: targetId,
  } as Record<string, string>;

  return (
    <button type="button" className={className} {...invokerAttrs} {...rest}>
      {children}
    </button>
  );
}

export interface DialogProps {
  /** Explicit ID for declarative `commandfor` binding. Defaults to a unique `useId()`. */
  id?: string;
  /** Visible heading rendered as `<h1>` (the first heading in modal scope) and bound via `aria-labelledby`. */
  title: string;
  /** Optional subtitle bound via `aria-describedby`. */
  description?: string;
  /**
   * Native `closedby` dismissal policy:
   * - `"closerequest"` (default): Esc / platform back gesture only
   * - `"any"`: Esc + clicking backdrop (light dismiss)
   * - `"none"`: Developer-controlled closing only (pair with `onCancel` for unsaved-changes guard)
   */
  closedBy?: DialogClosedBy;
  /** Accessible label for the visible close button in the header. */
  closeLabel?: string;
  /** Fires when the user requests closing via `Esc`, `requestClose()`, or `command="request-close"`. Call `event.preventDefault()` to keep the dialog open. */
  onCancel?: (event: Event) => void;
  /** Fires after the dialog closes with its `returnValue` (`""` when dismissed without choosing). Automatically resets `dialog.returnValue = ""`. */
  onClose?: (returnValue: string) => void;
  /** Optional ref to access the underlying `HTMLDialogElement` (e.g. `showModal()`). */
  ref?: Ref<HTMLDialogElement>;
  className?: string;
  children: ReactNode;
}

/**
 * Modern native modal `<dialog>` component.
 *
 * - Relies on native modal semantics (no `role="dialog"`, `aria-modal`, focus trap, or `inert` hacks).
 * - Prevents background scroll via CSS `overscroll-behavior: contain` without locking `html`/`body`.
 * - Supports `closedby="any"` light dismiss with pointer-bounds fallback for browsers lacking `closedby`.
 * - Animates entry/exit in the top layer with `@starting-style`, `overlay`, `allow-discrete`,
 *   and JS-awaited `[data-closing]` fallback for Firefox/Safari.
 * - Reads and immediately resets `dialog.returnValue = ""` on close to avoid stale values.
 */
export function Dialog({
  id,
  title,
  description,
  closedBy = 'closerequest',
  closeLabel = '닫기',
  onCancel,
  onClose,
  ref,
  className,
  children,
}: DialogProps) {
  const generatedId = useId();
  const dialogId = id ?? `dialog-${generatedId}`;
  const titleId = `${dialogId}-title`;
  const descriptionId = description ? `${dialogId}-description` : undefined;

  const internalRef = useRef<HTMLDialogElement | null>(null);
  const onCancelRef = useRef(onCancel);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCancelRef.current = onCancel;
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = internalRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.removeAttribute('data-closing');
      const returnValue = dialog.returnValue;
      // Reset returnValue so subsequent Esc/dismiss closes never leak a stale value
      dialog.returnValue = '';
      onCloseRef.current?.(returnValue);
    };

    const handleCancel = (event: Event) => {
      onCancelRef.current?.(event);
      if (event.defaultPrevented) return;

      // On browsers lacking native top-layer exit transitions, route Esc / requestClose
      // through closeTopLayer so exit transitions still play.
      if (!supportsTopLayerExit()) {
        event.preventDefault();
        void closeTopLayer(dialog);
      }
    };

    // Listen directly on the target element because native `command` events do not bubble
    const handleCommand = (event: Event) => {
      const commandEvent = event as Event & {
        command?: string;
        source?: HTMLElement | null;
      };
      if (commandEvent.command === 'show-modal') {
        dialog.removeAttribute('data-closing');
      } else if (commandEvent.command === 'close' && !supportsTopLayerExit()) {
        event.preventDefault();
        const buttonValue =
          commandEvent.source instanceof HTMLButtonElement &&
          commandEvent.source.value
            ? commandEvent.source.value
            : undefined;
        void closeTopLayer(dialog, buttonValue);
      }
    };

    // Preserve exit animation for `<form method="dialog">` on browsers without native exit
    const handleSubmit = (event: SubmitEvent) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const submitter = event.submitter as
        | HTMLButtonElement
        | HTMLInputElement
        | null;
      const effectiveMethod = (
        submitter?.getAttribute('formmethod') ??
        form.getAttribute('method') ??
        ''
      ).toLowerCase();

      if (effectiveMethod === 'dialog' && !supportsTopLayerExit()) {
        event.preventDefault();
        void closeTopLayer(dialog, submitter?.value ?? '');
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('command', handleCommand);
    dialog.addEventListener('submit', handleSubmit);

    // Fallback light-dismiss when `closedby="any"` is requested on browsers without native `closedBy`
    let removeLightDismiss: (() => void) | undefined;
    if (
      closedBy === 'any' &&
      typeof HTMLDialogElement !== 'undefined' &&
      !('closedBy' in HTMLDialogElement.prototype)
    ) {
      let pressedOutside = false;

      const handlePointerDown = (event: PointerEvent) => {
        pressedOutside = isPointerOutsideDialog(event, dialog);
      };

      const handlePointerUp = (event: PointerEvent) => {
        const shouldDismiss =
          pressedOutside && isPointerOutsideDialog(event, dialog);
        pressedOutside = false;
        if (shouldDismiss) {
          void closeTopLayer(dialog);
        }
      };

      const handlePointerCancel = () => {
        pressedOutside = false;
      };

      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
      dialog.addEventListener('pointercancel', handlePointerCancel);

      removeLightDismiss = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
        dialog.removeEventListener('pointercancel', handlePointerCancel);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('command', handleCommand);
      dialog.removeEventListener('submit', handleSubmit);
      removeLightDismiss?.();
    };
  }, [closedBy]);

  // Omit `closedby` when using the modal default ("closerequest")
  const closedByAttrs =
    closedBy !== 'closerequest'
      ? ({ closedby: closedBy } as Record<string, string>)
      : {};

  // Use `request-close` when an unsaved-changes guard (`onCancel` / `closedBy="none"`) is active
  const headerCloseCommand: DialogCommand =
    onCancel || closedBy === 'none' ? 'request-close' : 'close';

  return (
    <dialog
      ref={(node) => {
        internalRef.current = node;
        assignRef(ref, node);
      }}
      id={dialogId}
      className={className ? `mwt-dialog ${className}` : 'mwt-dialog'}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      {...closedByAttrs}
    >
      <header className="mwt-dialog__header">
        <div className="mwt-dialog__heading-group">
          <h1 id={titleId} className="mwt-dialog__title">
            {title}
          </h1>
          {description ? (
            <p id={descriptionId} className="mwt-dialog__description">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="mwt-dialog__close"
          aria-label={closeLabel}
          {...({
            command: headerCloseCommand,
            commandfor: dialogId,
          } as Record<string, string>)}
        >
          <CloseIcon />
        </button>
      </header>

      <div className="mwt-dialog__body">{children}</div>
    </dialog>
  );
}

export interface NonModalDialogProps {
  /** Explicit ID for declarative `commandfor` binding. */
  id?: string;
  /** Visible heading rendered as `<h2>` and bound via `aria-labelledby`. */
  title: string;
  /** Optional subtitle bound via `aria-describedby`. */
  description?: string;
  /** Popover dismissal mode: `"manual"` (explicit close only) or `"auto"` (light dismiss). */
  popoverMode?: 'auto' | 'manual';
  /** Accessible label for the visible close button. */
  closeLabel?: string;
  /** Fires whenever the popover dialog toggles open or closed. */
  onToggle?: (isOpen: boolean) => void;
  ref?: Ref<HTMLDialogElement>;
  className?: string;
  children: ReactNode;
}

/**
 * Non-modal top-layer `<dialog popover>` panel (Rule 2 of the Dialog guide).
 * Keeps the underlying page interactive while floating in the top layer,
 * includes a visible close button, and restores focus to the invoker when
 * dismissed via an internal button.
 */
export function NonModalDialog({
  id,
  title,
  description,
  popoverMode = 'manual',
  closeLabel = '패널 닫기',
  onToggle,
  ref,
  className,
  children,
}: NonModalDialogProps) {
  const generatedId = useId();
  const dialogId = id ?? `nonmodal-dialog-${generatedId}`;
  const titleId = `${dialogId}-title`;
  const descriptionId = description ? `${dialogId}-description` : undefined;

  const internalRef = useRef<HTMLDialogElement | null>(null);
  const lastInvokerRef = useRef<HTMLElement | null>(null);
  const closedFromInsideRef = useRef(false);
  const onToggleRef = useRef(onToggle);

  useEffect(() => {
    onToggleRef.current = onToggle;
  });

  useEffect(() => {
    const dialog = internalRef.current;
    if (!dialog) return;

    const handleCommand = (event: Event) => {
      const commandEvent = event as Event & {
        command?: string;
        source?: HTMLElement | null;
      };
      const source = commandEvent.source;

      if (
        (commandEvent.command === 'show-popover' ||
          commandEvent.command === 'toggle-popover') &&
        source &&
        !dialog.contains(source)
      ) {
        lastInvokerRef.current = source;
        dialog.removeAttribute('data-closing');
      }

      if (commandEvent.command === 'hide-popover') {
        if (source && dialog.contains(source)) {
          closedFromInsideRef.current = true;
        }
        if (!supportsTopLayerExit()) {
          event.preventDefault();
          void closeTopLayer(dialog);
        }
      }
    };

    const handleToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: 'open' | 'closed' };
      const isOpen = toggleEvent.newState === 'open';
      onToggleRef.current?.(isOpen);

      if (!isOpen) {
        dialog.removeAttribute('data-closing');
        if (closedFromInsideRef.current) {
          closedFromInsideRef.current = false;
          // Return focus to the trigger when dismissed by a button inside the popover
          lastInvokerRef.current?.focus();
        }
      }
    };

    dialog.addEventListener('command', handleCommand);
    dialog.addEventListener('toggle', handleToggle);

    return () => {
      dialog.removeEventListener('command', handleCommand);
      dialog.removeEventListener('toggle', handleToggle);
    };
  }, []);

  return (
    <dialog
      ref={(node) => {
        internalRef.current = node;
        assignRef(ref, node);
      }}
      id={dialogId}
      className={
        className
          ? `mwt-nonmodal-dialog ${className}`
          : 'mwt-nonmodal-dialog'
      }
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      {...({ popover: popoverMode } as Record<string, string>)}
    >
      <header className="mwt-dialog__header">
        <div className="mwt-dialog__heading-group">
          <h2 id={titleId} className="mwt-dialog__title">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="mwt-dialog__description">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          className="mwt-dialog__close"
          aria-label={closeLabel}
          {...({
            command: 'hide-popover',
            commandfor: dialogId,
          } as Record<string, string>)}
        >
          <CloseIcon />
        </button>
      </header>

      <div className="mwt-dialog__body">{children}</div>
    </dialog>
  );
}
