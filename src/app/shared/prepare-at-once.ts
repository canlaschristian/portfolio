import { fitGiantWords } from './giant-words';
import { holdPage } from './hold-page';
import { tooLow } from './media';

/**
 * Copies two functions into the finished page. They do their work from the first picture on, long
 * before the app has been downloaded.
 *
 * `holdPage` stands above everything else. The page itself may arrive in pieces, and the browser
 * paints what it has: nobody should see half a page before the loading screen covers it.
 * `fitGiantWords` stands below everything that it measures. It gives the giant words their size, and
 * again as soon as the real letters have taken the place of the stand-ins.
 */
export function prepareAtOnce(page: Document): void {
  const script = (code: string) => {
    const element = page.createElement('script');
    element.textContent = code;
    return element;
  };
  // The document that the page is built in knows neither `prepend` nor `append`.
  page.body.insertBefore(script(`(${holdPage})(${tooLow});`), page.body.firstChild);
  page.body.appendChild(
    script(`{
      const fit = ${fitGiantWords};
      fit();
      document.fonts.ready.then(fit);
    }`),
  );
}
