import logoUrl from '../assets/logo_1sk_icon.png';

interface LogoProps {
  className?: string;
  height?: number;
}

/** Единый логотип бренда для всех экранов приложения. */
export default function Logo({ className = '', height = 32 }: LogoProps) {
  return (
    <img
      src={logoUrl}
      alt="1СК"
      width={height}
      height={height}
      className={`max-w-full object-contain ${className}`}
    />
  );
}
