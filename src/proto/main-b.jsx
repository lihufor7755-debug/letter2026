import { createRoot } from 'react-dom/client'
import ProtoShell from './ProtoShell.jsx'
import ProtoB from './ProtoB.jsx'
import './proto.css'

createRoot(document.getElementById('root')).render(<ProtoShell label="B" Scene={ProtoB} />)
