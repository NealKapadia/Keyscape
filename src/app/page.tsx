import Three from './scripts/main.js';

export default function Home() {
  return (
    <>
        <head>
            <meta charSet="utf-8" />
            <title>Keyscape</title>
            <style
                dangerouslySetInnerHTML={{ __html: "\n      body { margin: 0; }\n    " }}
            />
        </head>
        <Three />
    </>
  );
}
