import { Directive, inject, input, TemplateRef } from '@angular/core';
import type { SplitTreeDetailContext, SplitTreeNodeBadgeContext } from './split-tree-view.types';

@Directive({ selector: 'ng-template[erpSplitTreeDetail]' })
export class SplitTreeDetailTemplate<T> {
  readonly erpSplitTreeDetail = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<SplitTreeDetailContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: SplitTreeDetailTemplate<T>,
    _context: unknown,
  ): _context is SplitTreeDetailContext<T> {
    return true;
  }
}

@Directive({ selector: 'ng-template[erpSplitTreeEmptyDetail]' })
export class SplitTreeEmptyDetailTemplate {
  readonly template = inject<TemplateRef<object>>(TemplateRef);
}

@Directive({ selector: 'ng-template[erpSplitTreeNodeBadges]' })
export class SplitTreeNodeBadgesTemplate<T> {
  readonly erpSplitTreeNodeBadges = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<SplitTreeNodeBadgeContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: SplitTreeNodeBadgesTemplate<T>,
    _context: unknown,
  ): _context is SplitTreeNodeBadgeContext<T> {
    return true;
  }
}
