import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar, IonTabButton } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { pricetagsOutline, settingsOutline } from 'ionicons/icons';

@Component({
  selector: 'app-mas',
  templateUrl: './mas.page.html',
  styleUrls: ['./mas.page.scss'],
  imports: [IonTabButton, IonContent, IonHeader, IonToolbar, IonTitle, IonList, IonItem, IonIcon, IonLabel,RouterLink],
})
export class MasPage {
  constructor() {
    addIcons({
      pricetagsOutline,
      settingsOutline,
    });
  }
}
