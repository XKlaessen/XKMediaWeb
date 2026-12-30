import { useId } from 'react';

// Het logo als tekening, dus scherp op elk formaat. Losse bestanden staan in de map logo/versies/.
// De kleuren komen uit app/globals.css (--c1 tot --c5).
export default function Logo({ media = false, className }: { media?: boolean; className?: string }) {
    const id = useId();
    const paint = `url(#${id})`;
    return (
        <svg viewBox={media ? '294 235 1385 947' : '304 245 1365 881'} role="img" aria-label="XKMedia" className={className}>
            <defs>
                <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="319" y1="0" x2="1654" y2="0">
                    {[0, 0.3, 0.52, 0.74, 1].map((offset, i) => (
                        <stop key={offset} offset={offset} style={{ stopColor: `var(--c${i + 1})` }} />
                    ))}
                </linearGradient>
            </defs>
            <path
                fill={paint}
                d="M418 369H714C750 416 790 470 830 521C872 575 915 628 960 686L1213 1011H957C930 1010 905 1000 893 984L797 856L698 1011H404L666 686ZM855 515L925 400C937 380 963 369 993 369H1234L986 682ZM1267 368.5H1542L1290 703L1530 1013L1248 1011L1005 699Z"
            />
            <path
                fill="none"
                stroke={paint}
                strokeWidth={media ? 10 : 24}
                d="M319 424V308A49 49 0 0 1 368 260H473.5M1489 260H1605A49 49 0 0 1 1654 309V414M319 957V1063A49 49 0 0 0 368 1111H484M1500 1111H1605A49 49 0 0 0 1654 1063V947"
            />
            {media && (
                <path
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="4.8"
                    strokeMiterlimit="2"
                    d="M950.5 1162V1049L993 1133L1035.5 1049V1162M1127 1051.5H1065V1159.5H1127M1065 1102.5H1115M1150 1051.5V1159.5H1180C1212 1159 1228 1139 1228 1105C1228 1072 1212 1052 1180 1051.5ZM1252.5 1049V1162M1274.5 1162L1318.5 1051L1362.5 1162M1289 1124.5H1348"
                />
            )}
        </svg>
    );
}
