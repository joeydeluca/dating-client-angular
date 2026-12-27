import {Component, OnInit} from '@angular/core';
import {Title, Meta} from '@angular/platform-browser';

@Component({
  selector: 'not-found',
  template: `
    <d-nav navType="NON_MEMBER"></d-nav>
    <div class="container mt-5 pt-4 text-center">
      <h1>Page not found</h1>
      <p>That URL is not a page on Ugly Schmucks.</p>
      <p><a routerLink="/">Go to the homepage</a> · <a routerLink="/profile-fix">Profile Fix</a></p>
    </div>
  `
})
export class NotFoundComponent implements OnInit {
  constructor(private title: Title, private meta: Meta) {}
  ngOnInit() {
    this.title.setTitle('Page not found | Ugly Schmucks');
    this.meta.updateTag({name: 'robots', content: 'noindex,follow'});
    this.meta.updateTag({name: 'description', content: 'This Ugly Schmucks URL does not exist.'});
  }
}
