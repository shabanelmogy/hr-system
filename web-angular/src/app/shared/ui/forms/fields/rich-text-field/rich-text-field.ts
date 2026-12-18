import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import { UiTextPipe } from '../../../../localization/public-api';
import { ActionButton } from '../../../buttons/public-api';
import { FormFieldControl } from '../../form-field-control';

export interface RichTextInsertion {
  readonly value: string;
  readonly label: string;
  readonly linkText?: string;
}

const formatNames = ['bold', 'italic', 'underline', 'bulletList', 'orderedList'] as const;
type Format = (typeof formatNames)[number];
const inertLinks = {
  click: (_view: unknown, event: MouseEvent) => {
    if (!(event.target instanceof Element) || !event.target.closest('a')) return false;
    event.preventDefault();
    return true;
  },
};

@Component({
  selector: 'erp-rich-text-field',
  imports: [ActionButton, UiTextPipe],
  providers: [{ provide: FormFieldControl, useExisting: forwardRef(() => RichTextField) }],
  templateUrl: './rich-text-field.html',
  styleUrl: './rich-text-field.scss',
  encapsulation: ViewEncapsulation.None,
})
export class RichTextField extends FormFieldControl<string> {
  readonly value = model('');
  readonly direction = input<'ltr' | 'rtl'>('ltr');
  readonly insertions = input<readonly RichTextInsertion[]>([]);
  readonly formats = formatNames;
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly editor = signal<Editor | null>(null);
  private readonly selectionRevision = signal(0);
  readonly ready = computed(() => this.editor() !== null);
  readonly locked = computed(() => this.isDisabled() || this.isReadOnly());
  readonly activeFormats = computed(() => {
    this.selectionRevision();
    const editor = this.editor();
    return new Set(this.formats.filter((format) => editor?.isActive(format)));
  });
  readonly canUndo = computed(() => {
    this.selectionRevision();
    return this.editor()?.can().undo() ?? false;
  });
  readonly canRedo = computed(() => {
    this.selectionRevision();
    return this.editor()?.can().redo() ?? false;
  });

  constructor() {
    super();
    afterNextRender(() => {
      this.loadedValue = this.value();
      this.editor.set(
        new Editor({
          element: this.host().nativeElement,
          extensions: [
            StarterKit.configure({
              heading: { levels: [1, 2, 3] },
              link: {
                openOnClick: false,
                autolink: false,
                linkOnPaste: false,
                HTMLAttributes: { target: null, rel: null, class: null },
                isAllowedUri: (url) =>
                  this.insertions().some(
                    (item) => item.linkText !== undefined && item.value === url,
                  ) || /^https:\/\//i.test(url),
              },
            }),
          ],
          content: this.loadedValue,
          editable: !this.locked(),
          onUpdate: ({ editor }) => {
            if (this.locked()) return;
            this.loadedValue = editor.getHTML();
            this.accept(this.loadedValue);
          },
          onTransaction: () => this.selectionRevision.update((revision) => revision + 1),
          onBlur: () => this.blur(),
        }),
      );
    });
    effect(() => {
      const editor = this.editor();
      const value = this.value();
      if (editor && value !== this.loadedValue) {
        this.loadedValue = value;
        editor.commands.setContent(value, { emitUpdate: false });
      }
    });
    effect(() => {
      const editor = this.editor();
      if (!editor) return;
      editor.setEditable(!this.locked(), false);
      editor.setOptions({
        editorProps: {
          handleDOMEvents: inertLinks,
          attributes: {
            id: this.id,
            dir: this.direction(),
            role: 'textbox',
            'aria-label': this.label(),
            'aria-multiline': 'true',
            'aria-required': String(this.required()),
            'aria-invalid': String(!!this.error()),
            'aria-describedby': this.describedBy() ?? '',
            'aria-readonly': String(this.isReadOnly()),
            'aria-disabled': String(this.isDisabled()),
          },
        },
      });
    });
    inject(DestroyRef).onDestroy(() => this.editor()?.destroy());
  }

  private loadedValue = '';

  writeValue(value: unknown): void {
    this.value.set(typeof value === 'string' ? value : '');
  }

  focus(): void {
    this.editor()?.commands.focus();
  }

  toggle(format: Format): void {
    if (this.locked()) return;
    const commands = this.editor()?.chain().focus();
    if (!commands) return;
    switch (format) {
      case 'bold':
        commands.toggleBold().run();
        break;
      case 'italic':
        commands.toggleItalic().run();
        break;
      case 'underline':
        commands.toggleUnderline().run();
        break;
      case 'bulletList':
        commands.toggleBulletList().run();
        break;
      case 'orderedList':
        commands.toggleOrderedList().run();
        break;
    }
  }

  history(action: 'undo' | 'redo'): void {
    if (!this.locked()) this.editor()?.chain().focus()[action]().run();
  }

  insert(item: RichTextInsertion): void {
    if (this.locked()) return;
    this.editor()
      ?.chain()
      .focus()
      .insertContent(
        item.linkText === undefined
          ? { type: 'text', text: item.value }
          : {
              type: 'text',
              text: item.linkText,
              marks: [{ type: 'link', attrs: { href: item.value } }],
            },
      )
      .run();
  }
}
