import { useEffect, useState } from "react";

type Form = {
  form_id: number;
  title: string;
  created_at: string;
};

function App() {
  const [forms, setForms] = useState<Form[]>([]);

  useEffect(() => {
    fetch("http://localhost:3000/api/forms")
      .then((response) => response.json())
      .then((data) => setForms(data));
  }, []);

  return (
    <div>
      <h1>Forms</h1>

      {forms.map((form) => (
        <div key={form.form_id}>
          <h2>{"Title: " + form.title}</h2>
          <p>{"Created At: " + form.created_at}</p>
        </div>
      ))}
    </div>
  );
}

export default App;