import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import {
  editorialSections,
  EditorialSection,
  editorialCardIcon,
  editorialBoardMember,
} from './editorial-sections';

/** A readable section layout for structured CMS profiles and programme descriptions. */
@Component({
  selector: 'app-editorial-body',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [IconComponent],
  template: `
    <article class="editorial-body" [class.editorial-body--profile]="profile()">
      @for (section of sections(); track $index) {
        <section
          class="editorial-body__section"
          [class.editorial-body__section--paired]="isPaired(section.heading)"
          [class.editorial-body__section--cards]="hasCards(section)"
          [class.editorial-body__section--board]="isBoard(section.heading)"
          [class.editorial-body__section--areas]="isAreas(section.heading)"
          [class.editorial-body__section--vision]="isVision(section.heading)"
          [class.editorial-body__section--locations]="isLocations(section.heading)"
          [attr.id]="section.id"
        >
          @if (section.heading) {
            <h2 class="editorial-body__heading">{{ section.heading }}</h2>
          }
          <div class="editorial-body__blocks">
            @for (block of section.blocks; track $index) {
              @if (block.items.length) {
                <ul class="editorial-body__cards" role="list">
                  @for (item of block.items; track $index) {
                    @if (isBoard(section.heading) ? boardMember(item) : null; as member) {
                      <li
                        class="editorial-body__member"
                        [class.editorial-body__member--officer]="member.officer"
                      >
                        <strong class="editorial-body__member-name">{{ member.name }}</strong>
                        <span class="editorial-body__member-role">{{ member.role }}</span>
                      </li>
                    } @else {
                      <li>
                        @if (cardIcon(section.heading, item); as icon) {
                          <span class="editorial-body__card-icon" aria-hidden="true"
                            ><app-icon [name]="icon" [size]="24"
                          /></span>
                        }
                        <div class="editorial-body__card-copy" [innerHTML]="item"></div>
                      </li>
                    }
                  }
                </ul>
              } @else {
                <div class="editorial-body__text prose" [innerHTML]="block.html"></div>
              }
            }
          </div>
        </section>
      }
    </article>
  `,
  styleUrl: './editorial-body.component.scss',
})
export class EditorialBodyComponent {
  readonly content = input<string | null | undefined>(null);
  readonly profile = input(false);
  protected readonly sections = computed(() => editorialSections(this.content()));

  protected hasCards(section: EditorialSection): boolean {
    return section.blocks.some((block) => block.items.length > 0);
  }

  protected isPaired(heading: string): boolean {
    return this.profile() && /^(our )?(vision|mission)$/i.test(heading.trim());
  }

  protected readonly cardIcon = editorialCardIcon;
  protected readonly boardMember = editorialBoardMember;

  protected isAreas(heading: string): boolean {
    return /^(our )?areas of work$/i.test(heading.trim());
  }

  protected isVision(heading: string): boolean {
    return this.profile() && /^(our )?vision$/i.test(heading.trim());
  }

  protected isLocations(heading: string): boolean {
    return /^(where we work|geographic presence|our locations)$/i.test(heading.trim());
  }

  protected isBoard(heading: string): boolean {
    return /board of directors|leadership/i.test(heading);
  }
}
