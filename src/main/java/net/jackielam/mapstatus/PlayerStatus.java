package net.jackielam.mapstatus;
import de.bluecolored.bluemap.api.BlueMapAPI;
import org.bukkit.Bukkit;
import org.bukkit.GameMode;
import org.bukkit.attribute.Attribute;
import org.bukkit.plugin.java.JavaPlugin;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public final class PlayerStatus extends JavaPlugin {
    private Path root;
    private boolean publishFailed;
    private boolean atomicWarning;
    private boolean atomicRequired;
    private boolean hideSneaking;
    public void onEnable() {
        saveDefaultConfig();
        atomicRequired = getConfig().getBoolean("require-atomic-move", false);
        hideSneaking = getConfig().getBoolean("hide-sneaking", true);
        root = Path.of(getConfig().getString("webroot", "/data/bluemap/web"));
        try {
            Files.createDirectories(root.resolve("player-status"));
            for (String name : new String[]{"status.js", "status.css"}) {
                try (var in = getResource(name)) {
                    Files.copy(in, root.resolve("player-status").resolve(name), StandardCopyOption.REPLACE_EXISTING);
                }
            }
            publish("[]");
        } catch (Exception e) { getLogger().severe(e.toString()); getServer().getPluginManager().disablePlugin(this); return; }
        Bukkit.getScheduler().runTaskTimer(this, this::update, 20, Math.max(10, getConfig().getLong("update-ticks",20)));
    }
    private void publish(String json) throws Exception {
        Path target = root.resolve("player-status/players.json");
        Path tmp = Files.createTempFile(target.getParent(), "players-", ".tmp");
        try {
            Files.writeString(tmp,json,StandardCharsets.UTF_8);
            try { Files.move(tmp,target,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE); }
            catch (AtomicMoveNotSupportedException e) {
                if (atomicRequired) throw e;
                if (!atomicWarning) {
                    getLogger().warning("Atomic file replacement is unavailable; using regular replacement.");
                    atomicWarning = true;
                }
                Files.move(tmp,target,StandardCopyOption.REPLACE_EXISTING);
            }
        } finally { Files.deleteIfExists(tmp); }
    }
    private void update() {
        var api = BlueMapAPI.getInstance();
        StringBuilder s = new StringBuilder("[");
        if (api.isPresent()) for (var p : Bukkit.getOnlinePlayers()) {
            if (!p.hasPermission("bluemapplayerstatus.share") || p.isDead() || p.isInvisible() || (hideSneaking && p.isSneaking()) || p.getGameMode()==GameMode.SPECTATOR || p.hasMetadata("vanished") || !api.get().getWebApp().getPlayerVisibility(p.getUniqueId())) continue;
            var l=p.getLocation(); var hp=p.getAttribute(Attribute.MAX_HEALTH); var armor=p.getAttribute(Attribute.ARMOR);
            if (s.length()>1) s.append(',');
            s.append(String.format(Locale.ROOT,"{\"name\":\"%s\",\"uuid\":\"%s\",\"yaw\":%.2f,\"health\":%.2f,\"max\":%.2f,\"food\":%d,\"armor\":%.1f,\"x\":%d,\"y\":%d,\"z\":%d}",p.getName(),p.getUniqueId(),l.getYaw(),p.getHealth(),hp==null?20:hp.getValue(),p.getFoodLevel(),armor==null?0:armor.getValue(),l.getBlockX(),l.getBlockY(),l.getBlockZ()));
        }
        try {
            publish(s.append(']').toString());
            publishFailed = false;
        } catch (Exception e) {
            if (!publishFailed) getLogger().warning("Unable to publish player status: " + e.getMessage());
            publishFailed = true;
        }
    }
    public void onDisable() { if(root!=null) try { publish("[]"); } catch(Exception ignored) {} }
}
