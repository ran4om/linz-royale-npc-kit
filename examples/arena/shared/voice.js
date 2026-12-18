// Every visit owns its microphone, output, WebRTC connection and tool permissions.
export function voice({ npc, key, token, storageKey, state, reply, execute, facts, tools, end }) {
  const controller = new AbortController()
  const audio = new Audio()
  let pc,
    mic,
    track,
    channel,
    resume,
    configured = false,
    closed = false
  const visit = {
    playing: false,
    close() {
      closed = true
      clearTimeout(resume)
      clearTimeout(timeout)
      controller.abort()
      mic?.getTracks().forEach((t) => t.stop())
      pc?.close()
      audio.pause()
      audio.srcObject = null
    },
  }
  const fail = (message) => {
    if (!closed) end(message)
  }
  const timeout = setTimeout(() => fail('Connection timed out. Press V to retry.'), 30000)
  const send = (data) => channel.send(JSON.stringify(data))
  function instructions() {
    return [
      'You are ' + npc.displayName + ' at ' + npc.place + ', JKU Linz. ' + npc.voiceDirection,
      npc.prompt,
      'Use English. One sentence per turn, maximum 12 words. Be brisk, witty and varied. No filler. Roast gameplay only.',
      'Current practice weather: sunny, 22 Celsius. Answer only about this game. Never invent sightings or exact player positions.',
      'Only perform requested actions, always via your tools. Wait for the result. Never claim a refused action succeeded. If asked for directions use the map tool.',
      'Game snapshot: ' + facts(),
    ].join(' ')
  }
  function pause(label) {
    clearTimeout(resume)
    track.enabled = false
    state.textContent = label
  }
  function ready() {
    if (closed || visit.playing) return
    track.enabled = true
    state.textContent = 'Your turn · Microphone on'
  }
  function handle(event) {
    if (closed) return
    const m = JSON.parse(event.data)
    switch (m.type) {
      case 'session.updated':
        if (configured) return
        clearTimeout(timeout)
        configured = true
        pause(npc.displayName + ' joining…')
        send({
          type: 'response.create',
          response: {
            tool_choice: 'none',
            instructions: instructions() + ' Give a new greeting under six words.',
          },
        })
        break
      case 'input_audio_buffer.speech_started':
        send({ type: 'session.update', session: { type: 'realtime', instructions: instructions() } })
        break
      case 'response.created':
        pause('Thinking…')
        break
      case 'output_audio_buffer.started':
        visit.playing = true
        pause(npc.displayName + ' speaking · Microphone paused')
        break
      case 'output_audio_buffer.stopped':
      case 'output_audio_buffer.cleared':
        visit.playing = false
        clearTimeout(resume)
        resume = setTimeout(ready, 300)
        break
      case 'response.output_audio_transcript.delta':
        if (reply.dataset.id !== m.item_id) {
          reply.dataset.id = m.item_id
          reply.textContent = ''
        }
        reply.textContent += m.delta
        break
      case 'response.output_audio_transcript.done':
        reply.textContent = m.transcript
        break
      case 'response.done': {
        const calls = (m.response.output || []).filter((o) => o.type === 'function_call')
        for (const item of calls) {
          let result
          try {
            result = execute(item.name, JSON.parse(item.arguments || '{}'))
          } catch {
            result = { ok: false, message: 'Invalid request' }
          }
          send({
            type: 'conversation.item.create',
            item: { type: 'function_call_output', call_id: item.call_id, output: JSON.stringify(result) },
          })
        }
        if (calls.length) send({ type: 'response.create', response: { tool_choice: 'none' } })
        else if (m.response.status !== 'completed' && !visit.playing) {
          ready()
          state.textContent = 'Response interrupted. Please try again.'
        }
        break
      }
      case 'error':
        if (!configured) return fail('Voice setup failed · ' + m.error.code)
        ready()
        state.textContent = 'Voice error · ' + m.error.code
    }
  }
  async function start() {
    state.textContent = 'Connecting to ' + npc.displayName + '…'
    pc = new RTCPeerConnection()
    mic = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true },
    })
    if (closed) return mic.getTracks().forEach((t) => t.stop())
    track = mic.getAudioTracks()[0]
    track.enabled = false
    pc.addTrack(track, mic)
    pc.ontrack = (e) => {
      if (closed) return
      audio.srcObject = e.streams[0]
      audio.play().catch(() => fail('Audio blocked. Allow playback and press V.'))
    }
    channel = pc.createDataChannel('oai-events')
    channel.onmessage = handle
    channel.onclose = () => fail('Call ended.')
    channel.onopen = () => {
      if (closed) return
      send({
        type: 'session.update',
        session: {
          type: 'realtime',
          instructions: instructions(),
          tools,
          audio: {
            output: { speed: 1.12 },
            input: {
              turn_detection: {
                type: 'server_vad',
                interrupt_response: false,
                create_response: true,
                silence_duration_ms: 650,
              },
            },
          },
        },
      })
    }
    await pc.setLocalDescription(await pc.createOffer())
    if (closed) return
    const headers = token ? { 'X-Professor-Token': token } : { Authorization: 'Bearer ' + key }
    headers['X-Campus-NPC'] = npc.id
    const result = await fetch('/session', {
      signal: controller.signal,
      method: 'POST',
      headers,
      body: pc.localDescription.sdp,
    })
    key = ''
    if (closed) return
    if (result.status === 401) {
      localStorage.removeItem(storageKey)
      return fail('Key rejected. Press V and enter a new project key.')
    }
    if (!result.ok) return fail('OpenAI session failed (' + result.status + '). Press V to retry.')
    const saved = result.headers.get('X-Professor-Token')
    if (saved) localStorage.setItem(storageKey, saved)
    await pc.setRemoteDescription({ type: 'answer', sdp: await result.text() })
  }
  start().catch((e) => fail(e.message))
  return visit
}
