import { Component, input } from '@angular/core';

@Component({
  selector: 'app-messages',
  template: `
    @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
    @if (saved()) { <p class="saved" role="status">{{ saved() }}</p> }
  `,
})
export class MessagesComponent {
  error = input('');
  saved = input('');
}
