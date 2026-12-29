import { Atom, BookOpen, CodeXml, Dna, FlaskConical, Landmark, Radical } from 'lucide-react';
import { Subject } from '../../types/grade';

function getSubjectIcon(subject: Subject) {
  const name = subject.name + ' ' + (subject.code ?? '');
  if (/calcul(us|o)|math|algebra|математ/i.test(name)) return Radical;
  if (/biolog|\bbio\b|біолог/i.test(name)) return Dna;
  if (/comput|program|\bcs\b|інформат/i.test(name)) return CodeXml;
  if (/history|civic|істор/i.test(name)) return Landmark;
  if (/chem|хімі/i.test(name)) return FlaskConical;
  if (/physics|фізик/i.test(name)) return Atom;
  return BookOpen;
}

export function SubjectIcon({ subject }: { subject: Subject }) {
  const Icon = getSubjectIcon(subject);
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]"
      style={{ color: subject.color, backgroundColor: `color-mix(in srgb, ${subject.color} 11%, transparent)` }}>
      <Icon size={19} aria-hidden="true"/>
    </span>
  );
}
