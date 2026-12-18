import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, input, SecurityContext } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
  selector: 'erp-inert-html-preview',
  templateUrl: './inert-html-preview.html',
  styleUrl: './inert-html-preview.scss',
})
export class InertHtmlPreview {
  readonly title = input.required<string>();
  readonly html = input.required<string>();
  readonly direction = input<'ltr' | 'rtl'>('ltr');
  private readonly sanitizer = inject(DomSanitizer);
  private readonly ownerDocument = inject(DOCUMENT);
  readonly document = computed(() => {
    const source = this.ownerDocument.createElement('template');
    source.innerHTML = this.sanitizer.sanitize(SecurityContext.HTML, this.html()) ?? '';
    for (const node of source.content.querySelectorAll('a, area')) node.removeAttribute('href');
    const policy =
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'\">";
    return this.sanitizer.bypassSecurityTrustHtml(
      '<!doctype html><html dir="' +
        this.direction() +
        '"><head>' +
        policy +
        '</head><body>' +
        source.innerHTML +
        '</body></html>',
    );
  });
}
