// Scrolls to a heading by its text, waiting for the content to be rendered; returns a cancel function.

const TIMEOUT = 3000;

const normalize = (text) => text.replace(/\s+/g, ' ').trim();

export default (getContainer, { title, occurrence }) => {
  const startedAt = Date.now();
  let frame;

  const tick = () => {
    const container = getContainer();

    const headings = container
      ? [...container.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(
          (element) => normalize(element.textContent) === normalize(title),
        )
      : [];

    const heading = headings[occurrence] || headings[0];

    if (heading) {
      heading.scrollIntoView({ block: 'start' });
    } else if (Date.now() - startedAt < TIMEOUT) {
      frame = requestAnimationFrame(tick);
    }
  };

  tick();
  return () => cancelAnimationFrame(frame);
};
