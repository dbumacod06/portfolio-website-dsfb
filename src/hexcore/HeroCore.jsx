import { useState } from 'react';

// The Hexcore opens while hovered. Touch and keyboard toggle it instead, and a
// mouse click while it is open looses a volley. The scene reads the data
// attributes and does the rest.
const HeroCore = ({ fallback }) => {
  const [hovered, setHovered] = useState(false);
  const [toggled, setToggled] = useState(false);
  const [volleys, setVolleys] = useState(0);

  const press = () => (hovered ? setVolleys((n) => n + 1) : setToggled((on) => !on));

  return (
    <button
      type="button"
      className="view core-view"
      data-view="core"
      data-open={hovered || toggled}
      data-volleys={volleys}
      aria-label="Open the Hexcore"
      aria-pressed={toggled}
      onClick={press}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovered(false)}
    >
      {fallback}
    </button>
  );
};

export default HeroCore;
