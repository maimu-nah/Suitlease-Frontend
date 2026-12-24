import logo from "../assets/SuitLeaseLogo.png";

export default function BrandLogo() {
  return (
    <span className="relative block aspect-[10/3] w-32 max-w-full overflow-hidden sm:w-40">
      {/* Frame the wordmark inside the transparent margins. */}
      <img
        src={logo}
        alt="Suitlease"
        className="absolute left-1/2 top-1/2 w-[170%] max-w-none -translate-x-1/2 -translate-y-1/2"
      />
    </span>
  );
}
