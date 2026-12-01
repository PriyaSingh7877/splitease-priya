
import React, { useState } from 'react'

function App() {

  const [people, setPeople] = useState([])
  const [name, setName] = useState('')

  const addPerson = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (people.length >= 6) return;
    if (people.includes(trimmed)) return;
    setPeople([...people, trimmed]);
    setName("")

  }

  return (
    <div >

      <h1> SplitEasy</h1>
      <h2> Add your friends</h2>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder='Enter a name'
      />

      <button onClick={addPerson}>Add</button>

      <ul>
        {people.map((p) => (
          <li key= {p}>{p}</li>

        ))}
      </ul>


    </div>
  )
}

export default App