import { useState } from 'react';

function SpeciesCard({ species }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="card" onClick={() => setOpen(!open)}>
      <h2>{species.name}</h2>
      <p>{species.type}</p>
      <p>{species.region}</p>
      <p>{species.danger}</p>
      {open && <p>{species.description}</p>}
    </div>
  );
}

export default SpeciesCard;
