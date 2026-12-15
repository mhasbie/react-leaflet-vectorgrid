/*! react-leaflet-vectorgrid v3.1.0 | MIT */
'use strict';

var react = require('react');
var reactLeaflet = require('react-leaflet');
var L = require('leaflet');
require('leaflet.vectorgrid');

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function isFunction(value) {
  return typeof value === "function";
}
function getFeatureContent(content, feature) {
  if (isFunction(content)) {
    return content(feature);
  }
  if (typeof content === "string" && (feature == null ? void 0 : feature.properties) && Object.prototype.hasOwnProperty.call(feature.properties, content)) {
    return String(feature.properties[content]);
  }
  return content;
}
function isDeepEqual(left, right) {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((value, index) => isDeepEqual(value, right[index]));
  }
  if (isObject(left) && isObject(right)) {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) return false;
    return leftKeys.every(
      (key) => Object.prototype.hasOwnProperty.call(right, key) && isDeepEqual(left[key], right[key])
    );
  }
  return false;
}
function assertProtobufSupport() {
  if (!L.vectorGrid || typeof L.vectorGrid.protobuf !== "function") {
    throw new Error(
      "react-leaflet-vectorgrid could not initialize the protobuf layer. Ensure leaflet and leaflet.vectorgrid resolve to the same Leaflet installation."
    );
  }
}
function patchVectorGridLayer(layer, interactive) {
  const originalCreateLayer = layer._createLayer;
  layer._createLayer = function(feature, pxPerExtent, layerStyle) {
    const createdLayer = originalCreateLayer.call(this, feature, pxPerExtent, layerStyle);
    if (feature.type === 1) {
      createdLayer.getLatLng = null;
    }
    if (!interactive) {
      createdLayer.options.interactive = false;
      createdLayer.options.bubblingMouseEvents = false;
      const originalRender = createdLayer.render;
      createdLayer.render = function(renderer, style) {
        const result = originalRender.call(this, renderer, style);
        if (this._path) {
          this._path.style.pointerEvents = "none";
        }
        return result;
      };
    }
    return createdLayer;
  };
  return layer;
}
const VectorGrid = react.forwardRef(function VectorGrid2(props, ref) {
  const map = reactLeaflet.useMap();
  const layerRef = react.useRef(null);
  const highlightRef = react.useRef(null);
  const activeRef = react.useRef(null);
  const latestPropsRef = react.useRef(props);
  const layerConfigurationRef = react.useRef(null);
  const layerMapRef = react.useRef(null);
  const eventDedupeRef = react.useRef(/* @__PURE__ */ new WeakMap());
  latestPropsRef.current = props;
  const getFeatureId = (feature) => {
    const { idField } = latestPropsRef.current;
    if (isFunction(idField)) {
      return idField(feature);
    }
    if (typeof idField === "string" && feature && feature.properties) {
      return feature.properties[idField];
    }
    return void 0;
  };
  const getFeature = (featureId) => {
    const { data, idField } = latestPropsRef.current;
    if (!data || !Array.isArray(data.features) || !idField) return {};
    const feature = data.features.find((item) => {
      if (!item) return false;
      if (isFunction(idField)) return getFeatureId(item) === featureId;
      return item.properties && item.properties[idField] === featureId;
    });
    return feature ? JSON.parse(JSON.stringify(feature)) : {};
  };
  const propagateEvent = (eventName, eventHandler, event) => {
    if (!isFunction(eventHandler)) return;
    const featureId = getFeatureId(event.layer);
    const originalEvent = event.originalEvent;
    if (originalEvent && (typeof originalEvent === "object" || typeof originalEvent === "function") && featureId !== void 0 && featureId !== null) {
      let eventKeys = eventDedupeRef.current.get(originalEvent);
      if (!eventKeys) {
        eventKeys = /* @__PURE__ */ new Set();
        eventDedupeRef.current.set(originalEvent, eventKeys);
      }
      const eventKey = `${eventName}:${String(featureId)}`;
      if (eventKeys.has(eventKey)) return;
      eventKeys.add(eventKey);
    }
    eventHandler({
      ...event,
      feature: getFeature(featureId)
    });
  };
  const clearHighlight = () => {
    var _a;
    if (highlightRef.current && highlightRef.current !== activeRef.current) {
      (_a = layerRef.current) == null ? void 0 : _a.resetFeatureStyle(highlightRef.current);
    }
    highlightRef.current = null;
  };
  const clearActive = () => {
    var _a;
    if (activeRef.current) {
      (_a = layerRef.current) == null ? void 0 : _a.resetFeatureStyle(activeRef.current);
    }
    activeRef.current = null;
  };
  const setFeatureStyle = (id, style) => {
    var _a;
    (_a = layerRef.current) == null ? void 0 : _a.setFeatureStyle(id, style);
  };
  const resetFeatureStyle = (id) => {
    var _a;
    (_a = layerRef.current) == null ? void 0 : _a.resetFeatureStyle(id);
  };
  react.useImperativeHandle(ref, () => ({
    setFeatureStyle,
    resetFeatureStyle,
    clearHighlight,
    clearActive,
    getFeature,
    get leafletElement() {
      return layerRef.current;
    }
  }), [props]);
  react.useEffect(() => {
    const {
      data,
      zIndex,
      style,
      hoverStyle,
      activeStyle,
      onClick,
      onMouseover,
      onMouseout,
      onDblclick,
      onContextmenu,
      vectorTileLayerStyles,
      url,
      maxNativeZoom,
      maxZoom,
      minZoom,
      subdomains,
      accessKey,
      accessToken,
      tolerance = 1e-6,
      type = "slicer",
      interactive = true,
      tooltip = null,
      tooltipClassName = "",
      popup = null,
      ...rest
    } = latestPropsRef.current;
    delete rest.leaflet;
    delete rest.idField;
    const layerConfiguration = {
      data,
      zIndex,
      style,
      hoverStyle,
      activeStyle,
      vectorTileLayerStyles,
      url,
      maxNativeZoom,
      maxZoom,
      minZoom,
      subdomains,
      accessKey,
      accessToken,
      tolerance,
      type,
      interactive,
      tooltip,
      tooltipClassName,
      popup,
      rest
    };
    if (layerMapRef.current === map && layerConfigurationRef.current && isDeepEqual(layerConfigurationRef.current, layerConfiguration)) {
      return;
    }
    if (layerRef.current) {
      clearHighlight();
      clearActive();
      map.removeLayer(layerRef.current);
      layerRef.current = null;
    }
    const baseStyle = (properties) => {
      if (isFunction(style)) {
        return style(properties);
      }
      if (isObject(style)) {
        return { ...style };
      }
      return {
        weight: 0.5,
        opacity: 1,
        color: "#ccc",
        fillColor: "#390870",
        fillOpacity: 0.6,
        fill: true,
        stroke: true
      };
    };
    const pane = rest.pane;
    const paneElement = pane ? map.getPane(pane) : null;
    const paneZIndex = paneElement ? Number(paneElement.style.zIndex) : void 0;
    let layer;
    if (type === "protobuf") {
      assertProtobufSupport();
      layer = L.vectorGrid.protobuf(url, {
        vectorTileLayerStyles,
        interactive,
        url,
        maxNativeZoom,
        subdomains,
        key: accessKey,
        token: accessToken,
        zIndex: zIndex != null ? zIndex : paneZIndex,
        getFeatureId,
        rendererFactory: L.svg.tile,
        maxZoom: maxZoom != null ? maxZoom : map.getMaxZoom(),
        minZoom: minZoom != null ? minZoom : map.getMinZoom(),
        ...rest
      });
    } else {
      layer = L.vectorGrid.slicer(data, {
        interactive,
        zIndex: zIndex != null ? zIndex : paneZIndex,
        getFeatureId,
        rendererFactory: L.svg.tile,
        maxZoom: maxZoom != null ? maxZoom : map.getMaxZoom(),
        minZoom: minZoom != null ? minZoom : map.getMinZoom(),
        tolerance,
        vectorTileLayerStyles: vectorTileLayerStyles || {
          sliced: (properties, zoom) => {
            const result = baseStyle(properties);
            result.fill = true;
            result.stroke = true;
            return result;
          }
        },
        ...rest
      });
    }
    patchVectorGridLayer(layer, interactive);
    layer.on("mouseover", (event) => {
      const { properties } = event.layer;
      const featureId = getFeatureId(event.layer);
      propagateEvent("mouseover", latestPropsRef.current.onMouseover, event);
      let hover;
      const latestHoverStyle = latestPropsRef.current.hoverStyle;
      if (isFunction(latestHoverStyle)) {
        hover = latestHoverStyle(properties);
      } else if (isObject(latestHoverStyle)) {
        hover = { ...latestHoverStyle };
      }
      if (hover && Object.keys(hover).length && featureId !== void 0 && featureId !== null) {
        clearHighlight();
        highlightRef.current = featureId;
        const hoverStyleValue = { ...baseStyle(properties), ...hover };
        setFeatureStyle(featureId, hoverStyleValue);
      }
    }).on("mouseout", (event) => {
      propagateEvent("mouseout", latestPropsRef.current.onMouseout, event);
      clearHighlight();
    }).on("click", (event) => {
      const { properties } = event.layer;
      const featureId = getFeatureId(event.layer);
      propagateEvent("click", latestPropsRef.current.onClick, event);
      let active;
      const latestActiveStyle = latestPropsRef.current.activeStyle;
      if (isFunction(latestActiveStyle)) {
        active = latestActiveStyle(properties);
      } else if (isObject(latestActiveStyle)) {
        active = { ...latestActiveStyle };
      }
      if (active && Object.keys(active).length && featureId !== void 0 && featureId !== null) {
        clearActive();
        activeRef.current = featureId;
        const activeStyleValue = { ...baseStyle(properties), ...active };
        setFeatureStyle(featureId, activeStyleValue);
      }
    }).on("dblclick", (event) => {
      propagateEvent("dblclick", latestPropsRef.current.onDblclick, event);
      clearActive();
    }).on("contextmenu", (event) => {
      propagateEvent("contextmenu", latestPropsRef.current.onContextmenu, event);
      clearActive();
    });
    layerRef.current = layer;
    layerConfigurationRef.current = layerConfiguration;
    layerMapRef.current = map;
    map.addLayer(layer);
    if (tooltip) {
      layer.on("mouseover", (event) => {
        layer.setTooltipContent(getFeatureContent(tooltip, event.layer));
      });
      layer.bindTooltip("", {
        sticky: true,
        direction: "auto",
        className: tooltipClassName
      });
    }
    if (popup) {
      layer.on("click", (event) => {
        layer.setPopupContent(getFeatureContent(popup, event.layer));
      });
      layer.bindPopup("");
    }
  }, [props, map]);
  react.useEffect(() => {
    return () => {
      clearHighlight();
      clearActive();
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
        layerRef.current = null;
      }
      layerConfigurationRef.current = null;
      layerMapRef.current = null;
    };
  }, [map]);
  return null;
});

module.exports = VectorGrid;
//# sourceMappingURL=index.cjs.map
