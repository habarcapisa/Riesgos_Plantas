cd C:\dev\matriz-riesgos-plantas\frontend

if (!(Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
}

npm install
npm run dev
