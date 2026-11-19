import { Component } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { homeOutline, swapHorizontalOutline, repeatOutline, pricetagsOutline, settingsOutline, calendarOutline, menuOutline } from 'ionicons/icons';

@Component({
  selector: 'app-main-layout',
  templateUrl: './main-layout.page.html',
  styleUrl: './main-layout.page.scss',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
})
export class MainLayoutPage {
  constructor() {
    addIcons({
      homeOutline,
      swapHorizontalOutline,
      repeatOutline,
      pricetagsOutline,
      settingsOutline,
      calendarOutline,
      menuOutline
    });
  }
}
