import { Shell, Stage } from './components/Shell'
import { DemoProvider } from './useDemo'

export default function App() {
  return (
    <DemoProvider>
      <Stage>
        <Shell />
      </Stage>
    </DemoProvider>
  )
}
