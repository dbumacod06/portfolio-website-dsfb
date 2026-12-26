import { useEffect, useRef, useState } from 'react';
import portrait from '../assets/photos/portrait.jpg';
import { HEX_PROJECTS, JOBS, LINKS } from '../constants/hexcore';
import HeroBackdrop from './HeroBackdrop';
import HeroCore from './HeroCore';
import HeroTitle from './HeroTitle';
import SectionBackdrop from './SectionBackdrop';
import Skills from './Skills';
import useHexcoreScene from './useHexcoreScene';
import { jobStep, readWorkPlace, work } from './workPlace';

// The address is stored encoded and only decoded in the browser, after the page
// has mounted, so scrapers reading the files never see it.
const useEmail = () => {
  const [email, setEmail] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setEmail(atob(LINKS.email)));
    return () => clearTimeout(timer);
  }, []);
  return email;
};

const NAV = [
  ['Work', 'work'],
  ['Projects', 'projects'],
  ['Expertise', 'expertise'],
  ['Contact', 'contact'],
];

// The notched ring, drawn. Same proportions as the 3D gates.
const Gate = ({ className }) => (
  <svg className={className} viewBox="0 0 200 200" fill="none" aria-hidden="true">
    <path d="M110 190.4 A91 91 0 1 0 90 190.4 L100 198 Z" stroke="currentColor" strokeWidth="2" />
    <path d="M108.5 183.6 A84 84 0 1 0 91.5 183.6 L100 190 Z" stroke="currentColor" strokeWidth=".75" opacity=".6" />
  </svg>
);

const External = () => (
  <svg className="external" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
    <path d="M3.5 2.5h6v6M9.5 2.5l-7 7" />
  </svg>
);

// Every section opens with the one above it dipping into it as a chevron.
const Edge = () => (
  <div className="edge" aria-hidden="true">
    <svg viewBox="0 0 120 38">
      <path className="edge-line" d="M20 .5 60 36.5 100 .5" />
    </svg>
  </div>
);

const Section = ({ id, title, children }) => (
  <section id={id} className={`section section-${id}`} data-section={id}>
    <SectionBackdrop motif={id} />
    <div className="section-inner">
      <h2>{title}</h2>
      {children}
    </div>
    {id !== 'contact' && <Edge />}
  </section>
);

// The second copy only fills the loop, so it is hidden from screen readers.
const TagStrip = ({ tags }) => (
  <div className="tags">
    {[false, true].map((copy) => (
      <ul key={String(copy)} aria-label={copy ? undefined : 'Built with'} aria-hidden={copy || undefined}>
        {tags.map((tag) => <li key={tag}>{tag}<i aria-hidden="true" /></li>)}
      </ul>
    ))}
  </div>
);

// Drawn stand-in for the 3D dial while it loads, or without WebGL.
const SkillRing = () => (
  <svg className="fallback skill-ring" viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M222 349.4A151 151 0 1 0 178 349.4L200 371Z" strokeWidth="2.5" />
    <circle cx="200" cy="200" r="138" opacity=".45" />
    <circle cx="200" cy="200" r="176" opacity=".3" strokeDasharray="1 7.2" strokeWidth="7" />
    <path d="M200 92 308 200 200 308 92 200Z" opacity=".55" />
    <path d="M200 122 278 200 200 278 122 200Z" strokeWidth="2" />
    <path d="M200 92V122M308 200H278M200 308V278M92 200H122" opacity=".55" />
    <circle cx="200" cy="200" r="34" opacity=".55" />
    <path className="skill-heart" d="M200 180 214 200 200 220 186 200Z" />
    {[[93, 93], [307, 93], [93, 307], [307, 307]].map(([x, y]) => (
      <path key={`${x}-${y}`} className="stud" d={`M${x} ${y - 13}L${x + 13} ${y} ${x} ${y + 13} ${x - 13} ${y}Z`} />
    ))}
  </svg>
);

const useCurrentSection = () => {
  const [current, setCurrent] = useState('top');
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.find((e) => e.isIntersecting);
        if (entry) setCurrent(entry.target.dataset.section);
      },
      { rootMargin: '-40% 0px -59.9% 0px' },
    );
    document.querySelectorAll('[data-section]').forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return current;
};

const useAtTop = () => {
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const update = () => setAtTop(window.scrollY < 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return atTop;
};

// The section holds still while scrolling steps through the jobs, then lets the
// page move on after the last one. As one description folds away the next one
// drops down.
const Work = () => {
  const [active, setActive] = useState(0);
  const track = useRef(null);

  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const jobs = [...track.current.querySelectorAll('.job')];
    const open = jobs.map(() => 0);
    let chosen = -1;
    let frame = 0;
    let last = 0;

    // The gates follow the scroll all the way. The text only takes its cue from
    // it: once a job is nearest, it opens fully by itself, so stopping between
    // two jobs never leaves a description half shown. `amount` is how much of
    // the remaining way to go now. Returns whether anything is still moving.
    const apply = (place, amount) => {
      work.place = place;
      // A little past halfway, so resting on the boundary cannot flicker.
      if (chosen < 0 || Math.abs(place - chosen) > 0.55) {
        chosen = Math.round(place);
        setActive(chosen);
      }
      let moving = false;
      jobs.forEach((job, i) => {
        const goal = i === chosen ? 1 : 0;
        if (open[i] === goal && job.style.getPropertyValue('--open')) return;
        open[i] += (goal - open[i]) * amount;
        if (Math.abs(goal - open[i]) < 0.003) open[i] = goal;
        else moving = true;
        job.style.setProperty('--open', open[i].toFixed(4));
      });
      return moving;
    };
    // Ease toward the scroll position so mouse-wheel steps still read as a glide.
    const follow = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const target = readWorkPlace(track.current, JOBS.length);
      const gap = target - work.place;
      const arrived = Math.abs(gap) < 0.001;
      const place = arrived ? target : work.place + gap * (1 - Math.exp(-7 * dt));
      const moving = apply(place, 1 - Math.exp(-9 * dt));
      frame = arrived && !moving ? 0 : requestAnimationFrame(follow);
    };
    const update = () => {
      if (still) apply(Math.round(readWorkPlace(track.current, JOBS.length)), 1);
      else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(follow);
      }
    };

    // Each job opens to exactly the height of its own text.
    const sizes = new ResizeObserver((entries) =>
      entries.forEach(({ target }) => target.closest('.job').style.setProperty('--slot', `${target.offsetHeight}px`)),
    );
    jobs.forEach((job) => sizes.observe(job.querySelector('.job-summary')));

    apply(Math.round(readWorkPlace(track.current, JOBS.length)), 1);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  const goTo = (index) => {
    const step = jobStep(track.current, JOBS.length);
    if (step <= 1) return;
    const top = track.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (index + 0.5) * step });
  };

  return (
    <section id="work" className="section section-work" data-section="work">
      <Edge />
      <div className="work-track" ref={track} style={{ '--jobs': JOBS.length }}>
        <div className="work-stage">
          <SectionBackdrop motif="work" />
          <h2>Work</h2>
          <div className="work">
            <ol className="jobs">
              {JOBS.map((job, i) => (
                <li
                  key={`${job.company}-${job.role}`}
                  className={`job${i === active ? ' is-active' : ''}${i < active ? ' is-past' : ''}`}
                  aria-current={i === active ? 'step' : undefined}
                >
                  <div className="job-info">
                    <h3><button type="button" onClick={() => goTo(i)}>{job.company}</button></h3>
                    <p className="job-role">{job.role}</p>
                    <p className="job-dates">{job.duration.replace(' - ', ' to ')}</p>
                  </div>
                  <div className="job-drop">
                    <ul className="job-summary">
                      {job.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  </div>
                </li>
              ))}
            </ol>
            <div className="view gates-view" data-view="gates" data-count={JOBS.length} data-active={active}><Gate className="fallback" /></div>
          </div>
        </div>
      </div>
    </section>
  );
};

const CopyEmail = ({ email }) => {
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (status === 'idle') return undefined;
    const timer = setTimeout(() => setStatus('idle'), 2400);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = () =>
    navigator.clipboard
      ? navigator.clipboard.writeText(email).then(() => setStatus('copied'), () => setStatus('failed'))
      : setStatus('failed');

  return (
    <button type="button" className="text-button" onClick={copy}>
      <span aria-live="polite">
        {{ idle: 'Copy email', copied: 'Copied', failed: 'Select the address to copy' }[status]}
      </span>
    </button>
  );
};

const Hexcore = () => {
  const current = useCurrentSection();
  const atTop = useAtTop();
  const email = useEmail();
  useHexcoreScene();

  return (
    <div className="page" data-current={current} data-at-top={atTop}>
      <a className="skip" href="#main">Skip to content</a>

      <header className="bar">
        <div className="bar-inner">
          <a href="#top" className="mark" aria-label="Back to top">
            <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              <path d="M18.5 22.1A10.5 10.5 0 1 0 9.5 22.1L14 26.2Z" />
              <path d="M14 8.5 17.2 13 14 17.5 10.8 13Z" fill="currentColor" stroke="none" />
            </svg>
          </a>
          <nav aria-label="Main">
            {NAV.map(([label, id]) => (
              <a key={id} href={`#${id}`} aria-current={current === id ? 'location' : undefined}>{label}</a>
            ))}
          </nav>
        </div>
      </header>

      <main id="main">
        <section id="top" className="hero-section" data-section="top">
          <HeroBackdrop />
          <div className="hero">
            <div className="hero-copy">
              <p className="hero-name">Dhoby Schon Fitz Bumacod</p>
              <HeroTitle />
              <p className="hero-intro">
                Leveraging high-precision engineering to architect resilient solutions that transform complex
                challenges into scalable business impact. Based in <em>Metro Manila, Philippines</em>.
              </p>
              <div className="hero-actions">
                <a className="button" href="#contact"><span>Reach Out</span></a>
                <a className="text-link" href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">
                  Connect on LinkedIn{'\u00a0'}<External />
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </div>
            <HeroCore fallback={<Gate className="fallback" />} />
          </div>
          <Edge />
        </section>

        <Work />

        <Section id="projects" title="Projects">
          <ul className="projects">
            {HEX_PROJECTS.map((project) => (
              <li key={project.id} className="project" data-project={project.id}>
                <div className="view project-view" data-view="project"><Gate className="fallback" /></div>
                <h3>
                  <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                    {project.title}{'\u00a0'}<External />
                    <span className="sr-only"> (code on GitHub, opens in a new tab)</span>
                  </a>
                </h3>
                <p>{project.summary}</p>
                <TagStrip tags={project.tags} />
              </li>
            ))}
          </ul>
        </Section>

        <Section id="expertise" title="Expertise">
          <Skills fallback={<SkillRing />} />
        </Section>

        <Section id="contact" title="Contact">
          <div className="contact">
            <div className="portrait">
              <Gate />
              <img src={portrait} width="640" height="640" loading="lazy" alt="Dhoby Bumacod smiling, in a black T-shirt" />
            </div>
            <p>
              Open to engineering projects and technical partnerships.
              <br />
              Computer Engineering at Mapua University
            </p>
            <a className="email" href={email ? `mailto:${email}` : undefined}>{email || '********@****.***'}</a>
            <div className="contact-links">
              <CopyEmail email={email} />
              <a className="text-link" href={LINKS.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn<External /></a>
              <a className="text-link" href={LINKS.github} target="_blank" rel="noopener noreferrer">GitHub<External /></a>
            </div>
          </div>
        </Section>
      </main>

      <footer className="footer">© {new Date().getFullYear()} Dhoby Schon Fitz Bumacod</footer>
    </div>
  );
};

export default Hexcore;
