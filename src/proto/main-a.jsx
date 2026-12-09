import { createRoot } from 'react-dom/client'
import ProtoShell from './ProtoShell.jsx'
import ProtoA from './ProtoA.jsx'
import './proto.css'

createRoot(document.getElementById('root')).render(<ProtoShell label="A" Scene={ProtoA} />)
