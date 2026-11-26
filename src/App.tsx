import { useState } from 'react'
import './App.css'
import Card from './components/Card'
import PhotoUpload from './components/PhotoUpload'
import type { User } from './types/user'

const user: User = {
  id: 1,
  name: 'sanja',
  email: 'sanjaa@gmail.com'

}
function App() {
  const [count, setCount] = useState(0)

  return (
    <>
     <main className="flex min-h-screen items-center justify-center bg-gray-100">
      <PhotoUpload/>
    </main>
    </>
  )
}

export default App
