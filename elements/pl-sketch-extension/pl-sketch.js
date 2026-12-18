/* global $ */
// STAR: registry of live SketchResponse instances, keyed by the element's
// answers-name. The upstream element keeps `si` as a local variable, so nothing
// outside this function can reach the running canvas. Our photo workflow has to
// add a curve to a canvas that is already on screen, so we publish the handle.
window.SketchExtensionInput = window.SketchExtensionInput || {}
window.SketchExtensionInput.instances = window.SketchExtensionInput.instances || {}

const starInstances = window.SketchExtensionInput.instances

window.SketchExtensionInput = Object.assign(function (id, overlaySolution = false, handDrawn = false) {
  function prepareData () {
    // Load SketchResponse
    const SketchResponse = window.sketchresponse.default
    const si = new SketchResponse(
      document.getElementById(id + '-si-container'),
      id,
      config
    )

    // STAR: publish the handle so the hand-drawn workflow can reach this canvas.
    starInstances[id] = si
    if (config.pointCalibration) {
      si.messageBus.on('ready', () => starDrawCalibrationPoints(id, config))
    }

    // STAR: the photo route, when the instructor turned it on for this question.
    if (handDrawn) {
      starAddHandDrawnButton(id, si, config)
    }

    // Inject overlay toggle button into si-container if it is enabled
    if (overlaySolution) {
      si.messageBus.on('ready', function (_) {
        const container = document.getElementById(id + '-si-container')
        const buttonWrapper = document.createElement('div')
        buttonWrapper.className = 'position-relative'
        buttonWrapper.innerHTML = `
        <button
            type="button"
            class="js-overlay-toggle btn btn-light border border-dark position-absolute translate-middle bottom-0 end-0 m-3"
            id="${id}-overlay-toggle"
            title="Toggle solution display"
            data-bs-toggle="tooltip"
            data-bs-placement="top"
            aria-label="Toggle solution display"
        >
            <i class="bi bi-layers-fill" aria-hidden="true"></i>
        </button>
      `
        container.append(buttonWrapper)

        const overlayButton = document.getElementById(id + '-overlay-toggle')
        overlayButton.addEventListener('click', function () {
          const overlays = document.querySelectorAll(`#${id}-si-container .overlay`)
          if (overlays.length > 0) {
            overlays.forEach((overlay) => {
              overlay.style.display = overlay.style.display === 'none' ? 'inherit' : 'none'
            })
            const icon = overlayButton.querySelector('i')
            if (icon) {
              icon.classList.toggle('bi-layers-half')
              icon.classList.toggle('bi-layers-fill')
            }
          }
        })
      })
    }

    si.messageBus.on('warnUser', function (_, error) {
      console.error(error)
    })
    const updateState = function () {
      const siGradeable = JSON.parse(si.getGradeable())
      const siState = JSON.parse(si.getState())
      if (config.calibrationPoints?.length) siState.calibrationPoints = config.calibrationPoints
      // State is needed for restoring submissions, gradeable for grading; merge the two dicts to reduce redundancy
      siState.gradeable = siGradeable.data
      $('#' + id + '-sketchresponse-submission').val(
        btoa(unescape(encodeURIComponent(JSON.stringify(siState))))
      )
    }
    // si.getGradeable exits drawing mode, so only call it upon form submission instead of live updates
    const questionForm = document.getElementById(id + '-si-container').closest('form')
    if (questionForm) {
      questionForm.addEventListener('submit', updateState)
    }
  }
  const configData = decodeURIComponent(escape(atob($('#' + id + '-sketchresponse-data').text())))
  const config = JSON.parse(configData)

  prepareData()
}, { instances: starInstances })

function starDrawCalibrationPoints (id, config) {
  const container = document.getElementById(id + '-si-container')
  const canvas = container.querySelector('svg.si-canvas')
  if (!canvas) return
  canvas.querySelector('.star-calibration-markers')?.remove()
  document.getElementById(id + '-calibration-key')?.remove()
  const points = config.calibrationPoints || []
  if (!points.length) return
  const make = name => document.createElementNS('http://www.w3.org/2000/svg', name)
  const layer = make('g')
  layer.setAttribute('class', 'star-calibration-markers')
  layer.setAttribute('pointer-events', 'none')
  const pixels = window.StarFit.graphToPixels(config, points.map(ref => ref.known))
  const key = document.createElement('details')
  key.id = id + '-calibration-key'
  const summary = document.createElement('summary')
  summary.textContent = 'Calibration points (' + points.length + ')'
  const list = document.createElement('ol')
  key.append(summary, list)
  points.forEach(({ known, onCurve }, i) => {
    const group = make('g')
    const description = '(' + known.join(', ') + '), ' + (onCurve ? 'on curve' : 'calibration reference')
    const item = document.createElement('li')
    item.textContent = description
    list.append(item)
    group.setAttribute('transform', 'translate(' + pixels[i].x + ' ' + pixels[i].y + ')')
    group.setAttribute('role', 'img')
    group.setAttribute('aria-label', 'Point ' + (i + 1) + ' ' + description)
    const circle = make('circle')
    circle.setAttribute('r', '4')
    circle.setAttribute('fill', onCurve ? '#175a91' : 'none')
    circle.setAttribute('stroke', '#175a91')
    circle.setAttribute('stroke-width', '2')
    const label = make('text')
    label.setAttribute('x', '6')
    label.setAttribute('y', '-5')
    label.setAttribute('fill', '#175a91')
    label.setAttribute('stroke', 'white')
    label.setAttribute('stroke-width', '3')
    label.setAttribute('paint-order', 'stroke')
    label.textContent = String(i + 1)
    group.append(circle, label)
    layer.append(group)
  })
  canvas.append(layer)
  container.after(key)
}

// ---------------------------------------------------------------------------
// STAR: hand-drawn submission route.
//
// Photo dialogs return graph coordinates to the canvas that opened them.
// ---------------------------------------------------------------------------

// Camera icon (Bootstrap Icons "camera-fill", MIT) drawn like the toolbar's own icons.
const STAR_PHOTO_ICON = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="-1 -1 18 18">' +
  '<path fill="black" d="M10.5 8.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0"/>' +
  '<path fill="black" d="M2 4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-1.172a2 ' +
  '2 0 0 1-1.414-.586l-.828-.828A2 2 0 0 0 9.172 2H6.828a2 2 0 0 0-1.414.586l-.828.828A2 2 0 0 1 ' +
  '3.172 4zm.5 2a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1m9 2.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0"/></svg>')

// SketchResponse builds its toolbar from "registerToolbarItem" events: the drawing tools
// first ("Select", "Your graph", ...), then a separator, then Delete/Undo/Redo/Help.
// The tools load asynchronously, so hooking the bus now (right after construction) lets
// us slip a "Photo" button in just before that first separator, i.e. right after the
// last drawing tool. The toolbar's own renderer then styles it, handles it on narrow
// screens (the "More" menu) and calls our action when it is pressed.
function starRegisterPhotoTool (id, si, open) {
  const bus = si && si.messageBus
  if (!bus || typeof bus.emit !== 'function') return false
  const emit = bus.emit
  let added = false
  bus.emit = function (event, item) {
    if (!added && event === 'registerToolbarItem' && item && item.type === 'separator') {
      added = true
      emit.call(bus, 'registerToolbarItem', {
        type: 'button',
        id: id + '-star-photo',
        label: 'Photo',
        icon: { src: STAR_PHOTO_ICON, alt: 'Photo' },
        action: open
      })
    }
    return emit.apply(bus, arguments)
  }
  return true
}

// `config` has to be passed in: it is a local inside window.SketchExtensionInput and is
// not visible from out here.
function starAddHandDrawnButton (id, si, config) {
  let openPanel = function () {}
  const toolbarHooked = starRegisterPhotoTool(id, si, function () { openPanel() })
  const mount = function () {
    const container = document.getElementById(id + '-si-container')
    if (!container || document.getElementById(id + '-star-panel')) return

    // Normally the photo route is a "Photo" button in the canvas toolbar (registered
    // below, before the toolbar is built). If that hook could not be installed, fall
    // back to a small floating camera button so the route never silently disappears.
    if (!toolbarHooked) {
      const wrapper = document.createElement('div')
      wrapper.className = 'position-relative'
      wrapper.innerHTML = `
        <button
          type="button"
          class="btn btn-light border border-dark position-absolute translate-middle bottom-0 start-0 m-3"
          id="${id}-star-photo-btn"
          title="Submit a photo of a hand-drawn graph"
          aria-label="Submit a photo of a hand-drawn graph"
        >
          <i class="bi bi-camera-fill" aria-hidden="true"></i>
        </button>
      `
      container.append(wrapper)
      document.getElementById(id + '-star-photo-btn').addEventListener('click', function () { openPanel() })
    }

    const panel = document.createElement('dialog')
    panel.id = id + '-star-panel'
    panel.className = 'star-photo-panel'
    panel.hidden = true
    panel.setAttribute('aria-labelledby', id + '-star-title')
    panel.innerHTML = `
      <div class="star-photo-panel-inner">
        <div class="star-panel-header">
          <h5 id="${id}-star-title">Paper Graph Import</h5>
          <button type="button" class="btn btn-sm btn-light border" id="${id}-star-close">
            Close
          </button>
        </div>
        <div id="${id}-star-ui"></div>
      </div>
    `
    container.append(panel)
    let photoUI
    // The toolbar re-renders its buttons, so look the button up when we need it.
    const photoButton = function () {
      return document.getElementById(id + '-star-photo-btn') ||
        document.querySelector('[id="' + id + '-star-photo"] > button')
    }
    const closePanel = function () {
      if (photoUI && photoUI.stopCamera) photoUI.stopCamera()
      if (panel.open) panel.close()
      panel.hidden = true
      const button = photoButton()
      if (button) button.focus({ preventScroll: true })
    }

    // Open/close first. If building the capture UI below fails, the button
    // still works and the panel still opens — showing an error the student can
    // report, rather than a button that silently does nothing.
    openPanel = function () {
      panel.hidden = false
      if (!panel.open) panel.showModal()
      if (photoUI) photoUI.resizeView()
    }
    document.getElementById(id + '-star-close').addEventListener('click', function () {
      closePanel()
    })
    panel.addEventListener('cancel', function (event) {
      event.preventDefault()
      closePanel()
    })
    // Editing photo coordinates must not submit the surrounding question form
    // or send drawing shortcuts to the native canvas behind this dialog.
    panel.addEventListener('keydown', function (event) {
      event.stopPropagation()
      if (event.key === 'Enter' && event.target.matches('input[type="number"]')) event.preventDefault()
    })
    panel.addEventListener('keyup', function (event) {
      event.stopPropagation()
    })

    const traceWorkflow = config.photoWorkflow === 'trace'
    const importer = traceWorkflow ? window.StarPhotoTrace : window.StarPhoto
    try {
      photoUI = importer.create({
        root: document.getElementById(id + '-star-ui'),
        config,
        onConfirm: function (models, points = []) {
          const toolId = window.StarFit.curveToolId(config)
          if (!toolId) {
            return { ok: false, message: 'This question has no editable curve tool to draw into.' }
          }
          try {
            const curves = models.map(model => traceWorkflow ? window.StarFit.sampleCurve(model, 16) : model.points)
            window.StarFit.placeCurves(si, config, toolId, curves, {
              nativeControls: !traceWorkflow,
              preserveCorners: traceWorkflow && models.map(model => model.family === 'trace')
            })
            if (config.pointCalibration) {
              config.calibrationPoints = points.map(({ known, onCurve }) => ({ known, onCurve }))
              starDrawCalibrationPoints(id, config)
            }
          } catch (err) {
            return { ok: false, message: 'Could not place the curve: ' + err.message }
          }
          closePanel()
          return { ok: true, message: models.length === 1 ? 'Curve placed on the canvas.' : 'All branches placed on the canvas.' }
        }
      })
    } catch (err) {
      console.error('[STAR] could not build the capture UI', err)
      document.getElementById(id + '-star-ui').innerHTML =
        '<p class="text-danger">The photo tool failed to load: ' + err.message + '</p>'
    }
  }

  // Wait for the canvas to finish building before adding to it, the same way
  // the overlay toggle does. Fall back to mounting directly if the bus is
  // missing, so a change upstream cannot silently remove the button.
  if (si && si.messageBus && typeof si.messageBus.on === 'function') {
    si.messageBus.on('ready', mount)
  } else {
    mount()
  }
}
