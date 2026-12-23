import { Component } from '@angular/core';
import { ContactLinks } from '../../shared/contact-links';
import { GiantWord } from '../../shared/giant-word';

/** The last stop: how to reach me. */
@Component({
  selector: 'app-contact',
  imports: [ContactLinks, GiantWord],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {}
